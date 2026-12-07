import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CENTER, normalizeBuildings } from "../lib/geo.js";
import { createCityGeometry, getBuildingForFace } from "./buildingGeometry.js";

function ringAt(x, z, halfWidth, halfDepth) {
  const latitudeRadians = (CENTER.lat * Math.PI) / 180;
  const toGeo = (localX, localZ) => [
    CENTER.lon + localX / (111320 * Math.cos(latitudeRadians)),
    CENTER.lat - localZ / 110540,
  ];
  return [
    toGeo(x - halfWidth, z - halfDepth),
    toGeo(x + halfWidth, z - halfDepth),
    toGeo(x + halfWidth, z + halfDepth),
    toGeo(x - halfWidth, z + halfDepth),
    toGeo(x - halfWidth, z - halfDepth),
  ];
}

describe("merged city geometry", () => {
  it("builds the bundled footprints into one pickable mesh", () => {
    const data = JSON.parse(
      readFileSync(new URL("../../public/data/buildings.geojson", import.meta.url), "utf8"),
    );
    expect(data.attribution).toBe("\u00a9 OpenStreetMap contributors");
    const buildings = normalizeBuildings(data.features);
    const { geometry, ranges } = createCityGeometry(buildings);

    expect(ranges).toHaveLength(buildings.length);
    expect(ranges.length).toBeGreaterThan(100);
    expect(buildings.some((building) => building.isLandmark)).toBe(true);
    expect(geometry.getAttribute("position").count).toBeGreaterThan(0);
    expect(getBuildingForFace(ranges, ranges[0].startFace)).toBe(buildings[0].id);

    geometry.dispose();
  });

  it("extrudes MultiPolygon parts and retains polygon holes", () => {
    const feature = {
      type: "Feature",
      id: "multi",
      properties: { id: "multi", height: 18 },
      geometry: {
        type: "MultiPolygon",
        coordinates: [
          [ringAt(0, 0, 12, 12), ringAt(0, 0, 4, 4)],
          [ringAt(30, 0, 5, 5)],
        ],
      },
    };
    const invalid = {
      type: "Feature",
      id: "invalid",
      properties: { id: "invalid" },
      geometry: { type: "Polygon", coordinates: [["bad", "ring"]] },
    };
    const buildings = normalizeBuildings([feature, invalid]);
    const { geometry, ranges } = createCityGeometry(buildings);

    expect(ranges).toHaveLength(1);
    expect(getBuildingForFace(ranges, ranges[0].startFace)).toBe("multi");
    expect(geometry.getAttribute("position").count).toBeGreaterThan(0);

    geometry.dispose();
  });
});
