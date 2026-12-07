
# Midtown Manhattan Digital Twin

### Interactive 3D Urban Visualization & Building Analytics Dashboard

A browser-based 3D Digital Twin prototype that visualizes building footprints across Midtown Manhattan, New York City. The application combines geospatial data processing, interactive 3D rendering, live weather information, and simulated building analytics in a responsive dashboard.

Built with React, Three.js, React Three Fiber, and GeoJSON.

---

## Overview

Midtown Manhattan Digital Twin is an interactive urban visualization project designed to demonstrate how geospatial data can be transformed into a navigable 3D city environment.

The application renders building footprints as extruded 3D structures, allowing users to explore the city, select individual buildings, inspect simulated operational metrics, and visualize different environmental scenarios.

The dashboard combines two types of information:

- **Live data:** New York local time and current weather information from Open-Meteo.
- **Simulated data:** Building electricity consumption, water usage, indoor temperature, occupancy, and rush-hour activity.

This project is a frontend-focused Digital Twin prototype, not an operational IoT-based building management system.

## Key Features

### 1. Interactive 3D City Visualization

- Render Midtown Manhattan building footprints in a 3D environment.
- Convert geographic coordinates into a local 3D coordinate system.
- Support GeoJSON Polygon and MultiPolygon geometries.
- Extrude building footprints based on available building height information.
- Preserve polygon holes and handle invalid geometries.
- Highlight a selected landmark building.
- Navigate the city using orbit controls, zoom, and camera movement.
- Automatically fit the camera to the building dataset.

### 2. Building Inspection

Users can select individual buildings directly from the 3D scene.

Each building provides:

- Building name and identifier.
- Building height.
- Height data source.
- Simulated electricity consumption.
- Simulated water consumption.
- Simulated indoor temperature.
- Simulated occupancy rate.
- 24-hour simulated electricity consumption history.

Building details are displayed through an interactive information drawer.

### 3. Urban Analytics Dashboard

The dashboard provides an overview of simulated building conditions.

| Metric | Description |
|---|---|
| Total District Load | Aggregated simulated electricity consumption |
| Average Indoor Temperature | Average simulated indoor temperature |
| Busiest Building | Building with the highest simulated occupancy |
| Building Load Ranking | Top 10 buildings ranked by simulated electricity consumption |

Charts are implemented using Recharts.

### 4. Live Weather Integration

Integrated with the Open-Meteo API to retrieve current weather information for Midtown Manhattan.

Weather information includes:

- Current temperature.
- Apparent temperature.
- Relative humidity.
- Precipitation.
- Weather conditions.
- Wind speed.
- Observation/model timestamp.

The application refreshes weather information every 15 minutes.

Weather data represents model-based conditions for the selected geographic coordinates, not street-level sensor measurements.

### 5. New York Local Time

- Displays the current date and time in New York.
- Uses the `America/New_York` timezone.
- Updates the clock every second.
- Calculates simulation time using New York local time rather than the user's browser timezone.

### 6. Environmental Scenarios

**Day / Night Mode**
- Switch between daytime and nighttime lighting.
- Dynamically adjust ambient and directional lighting.
- Display nighttime building window effects.

**Rush Hour Simulation**
- Enable or disable simulated rush-hour activity.
- Animate traffic objects along illustrative road lanes.
- Adjust simulated building electricity consumption and occupancy.

### 7. Interactive Map Controls

- Toggle building visibility.
- Toggle illustrative road layers.
- Toggle the illustrative Hudson River layer.
- Toggle building labels.
- Expand the 3D map into fullscreen mode.
- Exit fullscreen using the Escape key.

### 8. Responsive Dashboard

- Responsive layout for desktop and mobile devices.
- Adaptive building information drawer.
- Mobile-friendly dashboard components.
- Interactive 3D scene controls.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React 18 | Component-based frontend architecture |
| JavaScript (ES Modules) | Application logic |
| Vite | Development server and build tool |
| Three.js | 3D rendering engine |
| React Three Fiber | React renderer for Three.js |
| React Three Drei | 3D helpers and scene controls |
| Ant Design | UI components and dashboard layout |
| Tailwind CSS | Utility-first styling |
| Recharts | Data visualization and analytics charts |
| GeoJSON | Geographic building data format |
| OpenStreetMap | Building footprint data source |
| Open-Meteo API | Weather information |
| Vitest | Unit and utility testing |

---

## Architecture

The project follows a modular frontend structure, separating application logic, data processing, 3D rendering, and UI components.

```text
r3f-demo/
│
├── public/
│   └── data/
│       └── buildings.geojson
│
├── src/
│   │
│   ├── components/
│   │   └── BuildingDetails.jsx
│   │
│   ├── hooks/
│   │   ├── useCityData.js
│   │   └── useLiveWeather.js
│   │
│   ├── lib/
│   │   ├── geo.js
│   │   ├── simulate.js
│   │   ├── weather.js
│   │   ├── geo.test.js
│   │   ├── simulate.test.js
│   │   └── weather.test.js
│   │
│   ├── scene/
│   │   ├── CityScene.jsx
│   │   ├── buildingGeometry.js
│   │   └── buildingGeometry.test.js
│   │
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
│
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── README.md
```

### Main Modules

**App.jsx**
- Main application entry point.
- Manages dashboard state and UI interactions.
- Coordinates building data, weather information, and simulated metrics.
- Handles fullscreen and responsive behavior.

**CityScene.jsx**
- Responsible for the Three.js rendering environment.
- Manages lighting, camera controls, building layers, and animated objects.
- Handles camera positioning and building selection.

**buildingGeometry.js**
- Converts geographic building footprints into Three.js extruded geometries.
- Supports Polygon and MultiPolygon structures.
- Merges building geometries into a combined mesh.
- Maintains face ranges for identifying individual buildings during selection.

**geo.js**
- Processes GeoJSON features.
- Converts longitude and latitude into local coordinates.
- Determines building heights using available metadata.
- Calculates building footprint areas.
- Identifies and normalizes the focus building.

**simulate.js**
- Generates deterministic simulated building metrics.
- Calculates electricity, water, temperature, and occupancy.
- Generates 24-hour simulated historical data.
- Applies simulated rush-hour adjustments.

**useCityData.js**
- Loads static GeoJSON building data.
- Validates the GeoJSON FeatureCollection.
- Handles loading states and request errors.

**useLiveWeather.js**
- Fetches current weather information from Open-Meteo.
- Handles API errors and request cancellation.
- Automatically refreshes weather data every 15 minutes.

**BuildingDetails.jsx**
- Displays selected building information.
- Presents simulated operational metrics.
- Visualizes historical electricity consumption.

---

## Geospatial Data Processing

The application uses OpenStreetMap building footprints exported into GeoJSON format.

### Geographic Area

The visualization focuses on Midtown Manhattan, New York City.

```text
Center:
Latitude:  40.7549
Longitude: -73.9840

Bounding Box:
West:  -73.9894
South:  40.7504
East:  -73.9786
North:  40.7594
```

### Coordinate Transformation

Geographic coordinates are projected into a local Cartesian coordinate system centered around Midtown Manhattan.

The implementation uses a local approximation based on latitude-adjusted longitude and latitude distances.

This allows geographic building footprints to be rendered as 3D geometry in Three.js.

### Building Height Resolution

Building heights are determined using the following priority:

1. `height` property when valid.
2. `num_floors` or `building:levels`, multiplied by 3 meters.
3. Default height of 12 meters when no usable height information exists.

The application also records the source of the building height.

### Geometry Processing

The geometry pipeline supports:

- Polygon geometries.
- MultiPolygon geometries.
- Polygon interior holes.
- Invalid footprint filtering.
- Extruded 3D building structures.
- Combined geometry generation.
- Building identification through face-index ranges.

The bundled dataset contains 668 OpenStreetMap building features. Building-part fragments are excluded during normalization to avoid overlapping building extrusions.

---

## Performance Optimization

Several techniques are implemented to improve 3D rendering efficiency.

### Geometry Merging

Building geometries are combined into a single BufferGeometry using Three.js `mergeGeometries()`.

This reduces the need to render each building as an independent mesh.

### Instanced Rendering

`InstancedMesh` is used for repeated visual elements, including:

- Nighttime building windows.
- Simulated rush-hour traffic objects.

This reduces draw-call overhead compared with creating separate mesh objects for every repeated element.

### Lazy Loading

React `lazy()` and `Suspense` are used to load the 3D scene and building details components when needed.

### Additional Optimizations

- Memoized calculations using `useMemo`.
- Reusable Three.js geometries.
- Disabled shadows in the main city scene.
- Controlled device pixel ratio.
- Frustum culling configuration for repeated scene objects.

Performance should be measured on the target device using browser developer tools rather than assuming a specific FPS benchmark.

---

## Installation & Setup

### Prerequisites

Make sure the following tools are installed:

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd r3f-demo
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start Development Server

```bash
npm run dev
```

Open the local development URL displayed by Vite.

### 4. Run Tests

```bash
npm test
```

### 5. Build for Production

```bash
npm run build
```

### 6. Preview Production Build

```bash
npm run preview
```

The production build is generated inside the `dist/` directory.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm test` | Execute Vitest test suite |
| `npm run build` | Generate production build |
| `npm run preview` | Preview production build locally |

---

## Testing

Vitest is used to test core application utilities and 3D geometry processing.

The test suite covers:

**Geospatial Utilities**
- Geographic coordinate projection.
- Building height resolution.
- Focus building identification.
- Building normalization.

**Simulation Utilities**
- Deterministic metric generation.
- Valid metric ranges.
- Rush-hour simulation behavior.
- 24-hour historical data generation.

**Weather Utilities**
- Weather code interpretation.
- New York timezone calculations.

**3D Geometry**
- Building geometry generation.
- Polygon and MultiPolygon handling.
- Interior polygon holes.
- Invalid geometry filtering.
- Building identification from mesh face ranges.

Run the test suite:

```bash
npm test
```

---

## Data Sources & Attribution

### OpenStreetMap

Building footprint data is derived from OpenStreetMap.

Attribution:

© OpenStreetMap contributors.

OpenStreetMap data is available under the Open Database License (ODbL).

https://www.openstreetmap.org/copyright

The bundled building dataset is a static snapshot and does not automatically synchronize with OpenStreetMap.

### Open-Meteo

Weather information is retrieved from the Open-Meteo API.

https://open-meteo.com/

Weather observations/model updates are requested every 15 minutes.

### 511NY

The Live Traffic button links to the official New York State traffic map.

https://511ny.org/

Traffic-speed information is not embedded into the application. The road grid and animated vehicles in the demo are illustrative and simulated.

---

## Limitations & Future Improvements

This project demonstrates a frontend Digital Twin visualization concept. Several capabilities would be required before it could become an operational urban digital twin.

Potential future improvements include:

- Integration with real IoT building sensors.
- Backend services for collecting and processing building telemetry.
- Database integration for historical building metrics.
- Real-time data streaming using WebSockets.
- Integration with actual traffic and transportation datasets.
- More accurate GIS coordinate reference systems.
- Building-level energy monitoring and analytics.
- Advanced time-series visualization.
- Performance profiling across different devices.

**Important:** Electricity consumption, water usage, indoor temperature, occupancy, and rush-hour activity are simulated values generated in the browser. They are not real sensor readings or verified operational measurements.

---

## Project Information

| Item | Details |
|---|---|
| Project Name | Midtown Manhattan Digital Twin |
| Project Type | 3D Web Application |
| Category | Digital Twin / Urban Visualization |
| Platform | Web Browser |
| Architecture | Frontend-only |
| Rendering | Three.js / WebGL |
| Data Format | GeoJSON |
| Testing | Vitest |
| Deployment | Static Web Hosting |

---

## Author

**[Your Name]**

Frontend Developer | React | JavaScript | Three.js

GitHub: [Your GitHub Profile](https://github.com/)

---

## License

This repository contains application code and bundled geographic data from OpenStreetMap.

OpenStreetMap-derived data remains subject to the Open Database License (ODbL). Review the applicable licensing requirements before redistributing the dataset or derivative databases.

EOF

