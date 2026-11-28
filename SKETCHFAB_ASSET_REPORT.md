# Chennai Hustle — Sketchfab 3D Asset Audit & Replacement Report

## 1. Official Sketchfab Download API Status

All 24 permitted `CC Attribution` 3D assets in [src/config/sketchfabCatalog.ts](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/config/sketchfabCatalog.ts) were downloaded via Sketchfab's official Download API (`GET https://api.sketchfab.com/v3/models/{uid}/download`) using [scripts/downloadSketchfabAssets.mjs](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/scripts/downloadSketchfabAssets.mjs) (`npm run sketchfab:download`) into `public/assets/sketchfab/<category>/` (`24/24` available in `src/config/sketchfabManifest.json`).

### Automated Maintenance Commands
1. Add `SKETCHFAB_API_TOKEN` in `.env.local` (git-ignored via `.gitignore`).
2. Run `npm run sketchfab:download` to verify/download any missing GLBs and regenerate `src/config/sketchfabManifest.json`.
3. Run `npm run sketchfab:sync` after manual additions into `public/assets/sketchfab/`.

---

## 2. Existing Three.js Asset Audit & Replacement Scope

| Category | Previous Placeholder / Asset | Target Component(s) | Upgrade Applied |
|---|---|---|---|
| **Existing Local GLBs (Characters)** | `Xbot.glb`, `Soldier.glb`, procedural `ChennaiHumanRig` | [AnimatedHumanNpc.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/AnimatedHumanNpc.tsx), [ChennaiStreetDetails.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/landmarks/ChennaiStreetDetails.tsx) | Replaced with rigged `male_pedestrian`, `female_pedestrian`, `police_officer` (Bearded man), and `construction_worker` Sketchfab GLBs with `AnimationMixer` |
| **Existing Local GLBs (Animals)** | `Cow.glb`, `Bull.glb`, `Husky.glb`, `ShibaInu.glb`, `Fox.glb`, `Parrot.glb`, `Stork.glb` (Quaternius CC0) | [AnimatedAnimal.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/AnimatedAnimal.tsx) | Preserved — rigged Quaternius CC0 animations active |
| **External CDN GLB Fallback** | `CesiumMilkTruck.glb` (`raw.githubusercontent.com`) | [TrafficSystem.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/systems/TrafficSystem.tsx) | Replaced by local `delivery_truck.glb` (`Shvan '92`), keeping oriented CDN fallback |
| **Player & Traffic Vehicles** | Box/Torus primitives (`VehicleGeometries`) across player mounts + 28 loop traffic agents + special vehicles | [PlayerController.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/PlayerController.tsx), [TrafficSystem.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/systems/TrafficSystem.tsx) | Replaced with `auto_rickshaw`, `mtc_bus`, `scooter`, `motorcycle`, `taxi_car`, `bicycle`, `delivery_truck` with `Box3` height normalization and `defaultRotY` forward alignment |
| **Procedural Buildings & Landmarks** | Tiered box temple (`UrbanLandmarks`), box storefronts, `TNHB` housing blocks | [UrbanLandmarks.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/landmarks/UrbanLandmarks.tsx), [BesantNagarNeighbourhood.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/landmarks/BesantNagarNeighbourhood.tsx) | Replaced/augmented with `hindu_temple`, `indian_shop`, `commercial_shop`, `apartment_block` preserving Rapier colliders |
| **Vegetation & Trees** | Box fronds + cylinder trunk (`CoconutPalm`) | [BesantNagarNeighbourhood.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/landmarks/BesantNagarNeighbourhood.tsx) | Replaced with single-mesh `coconut_palm.glb` |
| **Street Props & Equipment** | Box pushcarts, brass tea cylinders, wooden plank benches, cylinder streetlights, signal boxes, poles, bins, hoardings | [ChennaiStreetBusinesses.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/landmarks/ChennaiStreetBusinesses.tsx), [ChennaiStreetDetails.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/landmarks/ChennaiStreetDetails.tsx), [RoadLoop.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/RoadLoop.tsx), [TrafficSystem.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/systems/TrafficSystem.tsx), [BesantNagarNeighbourhood.tsx](file:///c:/Users/Anish/OneDrive/Documents/pro/chennai/src/world/landmarks/BesantNagarNeighbourhood.tsx) | Replaced with `food_cart`, `tea_boiler`, `park_bench`, `street_lamp`, `traffic_signal`, `utility_pole`, `dustbin`, `billboard` |

---

## 3. Verified Sketchfab Replacement Matrix

| Existing asset | Replacement model | Sketchfab URL | Creator | Licence | Status |
|---|---|---|---|---|---|
| Auto-Rickshaw (`auto_rickshaw`) | Autorikshaw - Indian Tuk Tuk (8,128 faces) | https://sketchfab.com/3d-models/autorikshaw-indian-tuk-tuk-5775d012693741008acff9dad410e92d | bhagathartworks | CC Attribution | Tested |
| MTC City Bus (`mtc_bus`) | Indian Bus 1 (4,076 faces) | https://sketchfab.com/3d-models/indian-bus-1-a76faa90aa424a44aa28449c11133ea2 | Car Simulator 2-Preview | CC Attribution | Integrated |
| 125cc Scooter (`scooter`) | MOPED Derbi DS-50 Scooter (10,996 faces) | https://sketchfab.com/3d-models/moped-derbi-ds-50-scooter-5e3ba0954ffc4a8f853c86cb7fdaa91b | Scanamatics | CC Attribution | Tested |
| Motorcycle (`motorcycle`) | Low Poly Motorcycle 001 (5,560 faces) | https://sketchfab.com/3d-models/low-poly-motorcycle-001-38a3b1f8cdb24a049d2430520eb9882a | ROH3D | CC Attribution | Integrated |
| City Taxi / Cab (`taxi_car`) | Canyon '75 Taxi - Low poly model (20,037 faces) | https://sketchfab.com/3d-models/canyon-75-taxi-low-poly-model-9e8f92a215784f3d8aaaaeab1bef54c4 | Daniel Zhabotinsky | CC Attribution | Tested |
| Borrowed Bicycle (`bicycle`) | Colorful Vintage Bicycle with Flower Basket (17,494 faces) | https://sketchfab.com/3d-models/colorful-vintage-bicycle-with-flower-basket-448ff9a078374968b3a5d7e6f4ff1284 | mah.in | CC Attribution | Tested |
| Delivery Truck / Van (`delivery_truck`) | Shvan '92 - Low poly model (23,045 faces) | https://sketchfab.com/3d-models/shvan-92-low-poly-model-09d718c9cf72401b8534d265a06a803f | Daniel Zhabotinsky | CC Attribution | Integrated |
| Male Pedestrian (`male_pedestrian`) | Low poly ordinary man in shirt and pants (3,296 faces, 11 anims) | https://sketchfab.com/3d-models/low-poly-ordinary-man-in-shirt-and-pants-f658b9e1bb324f2ab1e9f00d7d6b4065 | Agor_2012 | CC Attribution | Tested |
| Female Pedestrian (`female_pedestrian`) | Nilda Female Character Walk Animation (12,352 faces, 1 anim) | https://sketchfab.com/3d-models/nilda-female-character-walk-animation-d3f65ad04ec845b197a689db48ec4329 | ijiklvn | CC Attribution | Integrated |
| Police / Resident NPC (`police_officer`) | Bearded man - Low poly animated (3,480 faces, 10 anims) | https://sketchfab.com/3d-models/bearded-man-low-poly-animated-5718a53d18a142f686b1d9f02a637773 | Agor_2012 | CC Attribution | Integrated |
| Construction Worker (`construction_worker`) | Low-Poly Construction workers (animated) (7,180 faces, 1 anim) | https://sketchfab.com/3d-models/low-poly-construction-workers-animated-7b62e6e1b58c476f8b421dd007a4ff90 | Jungle Jim | CC Attribution | Tested |
| Indian Local Shop (`indian_shop`) | Bhelpuri Shop By Ajay \|indian local shop (14,372 faces, 1 anim) | https://sketchfab.com/3d-models/bhelpuri-shop-by-ajay-indian-local-shop-b8449c559da9434fbcdfcfcc92a5a082 | AJAY | CC Attribution | Tested |
| Commercial Shop (`commercial_shop`) | Asian Shop 3 (2,140 faces) | https://sketchfab.com/3d-models/asian-shop-3-394c12734ffd449db984f2ac6a72aa62 | abhayexe | CC Attribution | Tested |
| Apartment Complex (`apartment_block`) | Realistic Tiling Apartment Building low-poly (11,607 faces) | https://sketchfab.com/3d-models/realistic-tiling-apartment-building-low-poly-12dc03948fd24f23af477cc8e5445353 | kyantoran | CC Attribution | Tested |
| South Indian Temple (`hindu_temple`) | South Indian Temple - Modular Kit (8,349 faces) | https://sketchfab.com/3d-models/south-indian-temple-modular-kit-25f0176668004faa98ec351e04e58920 | rSquare | CC Attribution | Tested |
| Coconut Palm Tree (`coconut_palm`) | Coconut Tree (678 faces) | https://sketchfab.com/3d-models/coconut-tree-d141941578044b0f861ca83b36d4c411 | sujirour | CC Attribution | Tested |
| Street Food Pushcart (`food_cart`) | BanhMi Cart (7,130 faces) | https://sketchfab.com/3d-models/banhmi-cart-f45b8dfd3a874779ac18323399a10258 | Khoa Nguyen | CC Attribution | Integrated |
| Tea Kadai Samovar (`tea_boiler`) | Vintage Copper Tea Boiler (Indian Style) (6,820 faces) | https://sketchfab.com/3d-models/vintage-copper-tea-boiler-indian-style-93f52b0eba8a42aea3bba2c67be1bfdf | Praveen Kumar | CC Attribution | Integrated |
| Roadside Bench (`park_bench`) | Classic Park Bench (Low Poly) (4,796 faces) | https://sketchfab.com/3d-models/classic-park-bench-low-poly-01a5b64427984632bb44242da3813bb1 | Berk Gedik | CC Attribution | Tested |
| Street Lamp (`street_lamp`) | Street lamp (low poly) (972 faces) | https://sketchfab.com/3d-models/street-lamp-low-poly-17e2bc2ec7de42d08d98e3a6c886a8b2 | pinokio21 | CC Attribution | Tested |
| Traffic Light (`traffic_signal`) | Traffic Light (Low Poly) (4,128 faces) | https://sketchfab.com/3d-models/traffic-light-low-poly-8db89d219a60466da1995316d83af100 | game_travel | CC Attribution | Integrated |
| Electric Utility Pole (`utility_pole`) | Rooftop Utility Pole (15,892 faces) | https://sketchfab.com/3d-models/rooftop-utility-pole-9ed483258b8b45a898783270a6544286 | TomasKiniulis | CC Attribution | Tested |
| Municipal Dustbin (`dustbin`) | Garbage Bin (5,690 faces) | https://sketchfab.com/3d-models/garbage-bin-fba6b5a8afdd4eb0a43be29aabceb3d6 | Rob Ortiz | CC Attribution | Tested |
| Roadside Billboard (`billboard`) | Street billboard (240 faces) | https://sketchfab.com/3d-models/street-billboard-2e0e7e7046044f70b6283547d7f243a9 | EVID | CC Attribution | Tested |
| *Rejected: Street Light Pack* | Classic Street Light Pack (96,736 faces) | https://sketchfab.com/3d-models/classic-street-light-pack-367bf01e57b2492ab29eed7a8b58ee57 | Nelesh_surve | CC Attribution-NonCommercial-NoDerivs | Rejected due to licence or quality |
| *Rejected: Auto Rickshaw (High-Poly)* | Auto Rickshaw (234,329 faces) | https://sketchfab.com/3d-models/auto-rickshaw-751ab956e2ff47b481cb31e84b82b904 | Sai | CC Attribution | Rejected due to licence or quality |
| *Rejected: Police NPC (Styled Non-Uniform)* | Miles Morales - Blender Cycles with Rig (6,954 faces) | https://sketchfab.com/3d-models/miles-morales-blender-cycles-with-rig-5d812244f02c402ba7d0747338d2183e | Darth Iron | CC Attribution | Rejected due to licence or quality |
| *Rejected: Multi-Bike Pack* | Ultra Low Poly Bicycles \| set of 3 (3,110 faces) | https://sketchfab.com/3d-models/ultra-low-poly-bicycles-set-of-3-fca3293dcac3417ebce7625f5261275c | MechanicalOnion | CC Attribution | Rejected due to licence or quality (multi-bike cluster mesh) |
| *Rejected: Male NPC (Missing Head Mesh)* | Business Man - Low Polygon game character (4,574 faces) | https://sketchfab.com/3d-models/business-man-low-polygon-game-character-b6f6740f883b4749abac47af0045a9dd | manoeldarochadeoliveira | CC Attribution | Rejected due to licence or quality (missing head mesh in GLB) |
| *Rejected: Female NPC (Untextured Clay)* | Low-poly Woman (2,564 faces) | https://sketchfab.com/3d-models/low-poly-woman-752778128b9a4b578586dbce40c0366f | Razvan Savescu | CC Attribution | Rejected due to licence or quality (untextured surface) |
| *Rejected: Police NPC (Chibi Proportions)* | Police Officer Redford - Proto Series - Free (2,820 faces) | https://sketchfab.com/3d-models/police-officer-redford-proto-series-free-640fb510c1f248219dbb3baf452bb4d2 | BitGem | CC Attribution | Rejected due to licence or quality (stylized chibi proportions) |
| *Rejected: City Skyline Pack* | Asian Themed Low Poly Night City Buildings (6,435 faces) | https://sketchfab.com/3d-models/asian-themed-low-poly-night-city-buildings-9f0343aff4814b758dc6e905aba5b5e0 | 99.Miles | CC Attribution | Rejected due to licence or quality (multi-building skyline pack) |
| *Rejected: Multi-Tree Cluster Pack* | Coconut Palm (7,432 faces) | https://sketchfab.com/3d-models/coconut-palm-26e787f2ff2e4c0fb004c3b0210805a3 | evolveduk | CC Attribution | Rejected due to licence or quality (5-palm cluster pack) |
