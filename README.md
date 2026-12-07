# Midtown Manhattan Digital Twin demo

A browser-only 3D neighborhood dashboard centered on Midtown Manhattan, New York City (`40.7549, -73.9840`). The demo combines real OpenStreetMap building footprints with live NYC local time and near-real-time weather. Building energy, water, occupancy, and the optional rush-hour animation remain simulated; this is not an operational digital twin.

## Run locally

```powershell
npm install
npm run dev
npm test
npm run build
```

The static `dist/` output is ready to deploy to Vercel. No server, API key, or browser storage is required.

Use **Expand map** to open the 3D view edge-to-edge; the initial camera fits the downloaded building extents. Press Escape or **Exit map** to return to the dashboard.

## Map data

`public/data/buildings.geojson` contains 668 static OpenStreetMap footprint features for this Midtown bbox; 646 building footprints are rendered (building-part fragments are skipped to avoid overlapping extrusions):

```text
west,south,east,north = -73.9894,40.7504,-73.9786,40.7594
Overpass order (south,west,north,east) = 40.7504,-73.9894,40.7594,-73.9786
```

The data was exported from OpenStreetMap ways with the `building` tag using Overpass. To refresh the static geometry, run this query in [Overpass Turbo](https://overpass-turbo.eu/) and export as GeoJSON to `public/data/buildings.geojson`:

```text
[out:json][timeout:60];
way["building"](40.7504,-73.9894,40.7594,-73.9786);
out tags geom;
```

The client supports Polygon and MultiPolygon geometry, polygon holes, and skips invalid footprints. Heights use `height`, then `num_floors` or `building:levels` multiplied by 3 m, then a clearly identified 12 m default. Footprints are projected around the Midtown center in `src/lib/geo.js` and merged into one vertex-colored mesh for rendering and picking.

**Attribution:** © OpenStreetMap contributors. Data is available under the [Open Database License (ODbL)](https://www.openstreetmap.org/copyright); follow its attribution and share-alike requirements when redistributing derived databases.

## Live data versus simulation

- **New York local time:** calculated in the browser with the `America/New_York` time zone.
- **Weather:** fetched from [Open-Meteo](https://open-meteo.com/) for the Midtown center. The weather model provides current conditions at 15-minute intervals; the UI shows the observation/model timestamp and refreshes every 15 minutes. This is not a street-level weather sensor.
- **Road traffic:** click **Live traffic** to open the official [511NY live map](https://511ny.org/). Its real-time traffic-speed overlay is not embedded in this demo: the public layer is delivered through the 511NY map, and the tested JSON endpoint did not return traffic observations. No vehicle speed or incident count is invented here.
- **Building load, indoor temperature, water, occupancy, and rush-hour animation:** simulated in the browser and labeled as such. They are not sourced from building sensors or government live feeds.
- The displayed road grid and Hudson River patch are illustrative, not surveyed GIS layers.

This is a portfolio demo, not a real Digital Twin. Do not use its simulated building metrics for decisions.

## Performance and reuse

The map uses a roughly 1 km² area to keep the 3D scene manageable. Building geometry is merged into a single mesh; night windows and animated rush-hour objects are instanced; shadows are disabled and the scene canvas is lazy-loaded. Measure FPS in Chrome DevTools (**More tools → Rendering → FPS meter**) on the target device rather than relying on an assumed benchmark. If frame rate is low, shrink the bbox or turn off optional layers.

To adapt the data pipeline to another neighborhood, update the bbox in the Overpass query and update `CENTER` in `src/lib/geo.js` to the new local-projection origin. Update the weather coordinates/time zone, traffic source link, and map attribution at the same time.
