/**
 * Official Sketchfab Download API v3 Server-Side Asset Downloader
 *
 * Uses official endpoints:
 *   GET https://api.sketchfab.com/v3/models/{uid}
 *   GET https://api.sketchfab.com/v3/models/{uid}/download   (requires SKETCHFAB_API_TOKEN)
 *
 * Credentials:
 *   Set SKETCHFAB_API_TOKEN in environment or in .env.local (never committed to GitHub!).
 *
 * Usage:
 *   npm run sketchfab:download                 # downloads all missing CC-BY / CC0 catalog assets
 *   node scripts/downloadSketchfabAssets.mjs auto_rickshaw mtc_bus
 */

import dns from 'dns';
import { execFileSync } from 'child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'fs';
import { dirname, extname, join } from 'path';
import { fileURLToPath } from 'url';
import { syncManifest } from './syncSketchfabManifest.mjs';

// Avoid Node/Windows IPv6 dual-stack ETIMEDOUT against multi-homed CDN endpoints
dns.setDefaultResultOrder('ipv4first');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function loadEnvToken() {
  if (process.env.SKETCHFAB_API_TOKEN) return process.env.SKETCHFAB_API_TOKEN.trim();
  for (const envFile of ['.env.local', '.env']) {
    const p = join(ROOT, envFile);
    if (!existsSync(p)) continue;
    const lines = readFileSync(p, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*SKETCHFAB_API_TOKEN\s*=\s*(.+?)\s*$/);
      if (m) return m[1].replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

function parseCatalog() {
  const txt = readFileSync(join(ROOT, 'src', 'config', 'sketchfabCatalog.ts'), 'utf8');
  const items = [];
  const blockRe = /\{\s*id:\s*'([^']+)'[\s\S]*?uid:\s*'([^']+)'[\s\S]*?localPath:\s*'([^']+)'[\s\S]*?\}/g;
  let m;
  while ((m = blockRe.exec(txt)) !== null) {
    items.push({ id: m[1], uid: m[2], localPath: m[3] });
  }
  return items;
}

function findLargestGlb(dir) {
  let best = null;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = findLargestGlb(full);
      if (nested) best = best || nested;
    } else if (extname(entry.name).toLowerCase() === '.glb') {
      best = full;
    }
  }
  return best;
}

async function fetchJsonWithRetry(url, token, retries = 3) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Token ${token}` },
        signal: AbortSignal.timeout(25000),
      });
      return res;
    } catch (e) {
      lastErr = e;
      await sleep(800 * (i + 1));
    }
  }
  throw lastErr;
}

async function downloadFileToPath(url, destFile) {
  // Try Node fetch first (with IPv4 + 60s timeout); fall back to curl -4 on CDN socket timeout
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(destFile, buf);
    return;
  } catch (err) {
    if (process.platform === 'win32') {
      execFileSync('curl.exe', ['-4', '-fsSL', '--max-time', '90', '-o', destFile, url], { stdio: 'pipe' });
      return;
    }
    throw err;
  }
}

async function main() {
  const token = loadEnvToken();
  if (!token) {
    console.error('Missing SKETCHFAB_API_TOKEN. Create a Personal API Token at https://sketchfab.com/settings/password and add SKETCHFAB_API_TOKEN=... to .env.local');
    process.exit(1);
  }

  const filterIds = process.argv.slice(2);
  const catalog = parseCatalog();
  const targets = filterIds.length ? catalog.filter((c) => filterIds.includes(c.id)) : catalog;

  for (const item of targets) {
    const destPath = join(ROOT, 'public', item.localPath);
    const destGltf = destPath.replace(/\.glb$/i, '/scene.gltf');
    if (existsSync(destPath) || existsSync(destGltf)) {
      console.log(`[SKIP] ${item.id} already present`);
      continue;
    }

    try {
      const metaRes = await fetchJsonWithRetry(`https://api.sketchfab.com/v3/models/${item.uid}`, token);
      if (!metaRes.ok) {
        console.error(`[FAIL] ${item.id} metadata HTTP ${metaRes.status}`);
        continue;
      }
      const meta = await metaRes.json();
      const label = meta.license?.label || '';
      if (!meta.isDownloadable || label.includes('NonCommercial')) {
        console.error(`[REJECT] ${item.id} not downloadable or non-commercial (${label})`);
        continue;
      }

      const dlRes = await fetchJsonWithRetry(`https://api.sketchfab.com/v3/models/${item.uid}/download`, token);
      if (!dlRes.ok) {
        console.error(`[FAIL] ${item.id} download API HTTP ${dlRes.status}: ${await dlRes.text()}`);
        continue;
      }
      const dlJson = await dlRes.json();
      const isDirectGlb = Boolean(dlJson.glb?.url && !dlJson.glb.url.includes('.zip'));
      const archiveUrl = dlJson.glb?.url || dlJson.gltf?.url;
      if (!archiveUrl) {
        console.error(`[FAIL] ${item.id} returned no glb/gltf archive URL`);
        continue;
      }

      mkdirSync(dirname(destPath), { recursive: true });

      if (isDirectGlb) {
        await downloadFileToPath(archiveUrl, destPath);
        console.log(`[OK] Downloaded GLB -> ${item.localPath}`);
      } else {
        const tmpDir = join(ROOT, '.tmp-sketchfab', item.id);
        const tmpZip = join(tmpDir, 'model.zip');
        mkdirSync(tmpDir, { recursive: true });
        await downloadFileToPath(archiveUrl, tmpZip);
        if (process.platform === 'win32') {
          execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Path '${tmpZip}' -DestinationPath '${tmpDir}' -Force`]);
        } else {
          execFileSync('unzip', ['-o', tmpZip, '-d', tmpDir]);
        }
        rmSync(tmpZip, { force: true });

        const glbFile = findLargestGlb(tmpDir);
        if (glbFile) {
          copyFileSync(glbFile, destPath);
          console.log(`[OK] Extracted GLB -> ${item.localPath}`);
        } else {
          const destGltfDir = destPath.replace(/\.glb$/i, '');
          mkdirSync(destGltfDir, { recursive: true });
          if (process.platform === 'win32') {
            execFileSync('powershell', ['-NoProfile', '-Command', `Copy-Item -Path '${tmpDir}/*' -Destination '${destGltfDir}' -Recurse -Force`]);
          } else {
            execFileSync('cp', ['-r', `${tmpDir}/.`, destGltfDir]);
          }
          console.log(`[OK] Extracted glTF archive -> ${item.localPath.replace(/\.glb$/i, '')}/scene.gltf`);
        }
        rmSync(tmpDir, { recursive: true, force: true });
      }
      await sleep(300);
    } catch (err) {
      console.error(`[ERROR] ${item.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const tmpRoot = join(ROOT, '.tmp-sketchfab');
  if (existsSync(tmpRoot)) rmSync(tmpRoot, { recursive: true, force: true });
  syncManifest();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
