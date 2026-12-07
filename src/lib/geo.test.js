import { describe, expect, it } from "vitest";
import {
  CENTER,
  findFocusBuilding,
  getBuildingHeight,
  normalizeBuildings,
  projectCoordinates,
} from "./geo.js";

function polygonAt(x, z, width, depth, properties = {}) {
  const latitudeRadians = (CENTER.lat * Math.PI) / 180;
  const toGeo = (localX, localZ) => [
    CENTER.lon + localX / (111320 * Math.cos(latitudeRadians)),
    CENTER.lat - localZ / 110540,
  ];
  return {
    type: "Feature",
    properties,
    geometry: {
      type: "Polygon",
      coordinates: [[
        toGeo(x - width / 2, z - depth / 2),
        toGeo(x + width / 2, z - depth / 2),
        toGeo(x + width / 2, z + depth / 2),
        toGeo(x - width / 2, z + depth / 2),
        toGeo(x - width / 2, z - depth / 2),
      ]],
    },
  };
}

describe("geo utilities", () => {
  it("projects the configured center to the local origin", () => {
    expect(projectCoordinates(CENTER.lon, CENTER.lat)).toEqual({ x: 0, z: -0 });
  });

  it("uses height, floor count, then the documented default", () => {
    expect(getBuildingHeight({ properties: { height: "18 m" } })).toEqual({
      height: 18,
      source: "data",
    });
    expect(getBuildingHeight({ properties: { num_floors: "5" } })).toEqual({
      height: 15,
      source: "floors",
    });
    expect(getBuildingHeight({ properties: {} })).toEqual({
      height: 12,
      source: "default",
    });
    expect(getBuildingHeight({ properties: { height: "366" } })).toEqual({
      height: 366,
      source: "data",
    });
  });

  it("identifies the largest nearby footprint as a focus building without inventing its height", () => {
    const nearby = [
      polygonAt(35, 10, 28, 30, { id: "small" }),
      polygonAt(0, 0, 100, 70, { id: "landmark" }),
      polygonAt(380, 0, 200, 200, { id: "far" }),
    ];
    expect(findFocusBuilding(nearby).properties.id).toBe("landmark");

    const normalized = normalizeBuildings(nearby);
    const landmark = normalized.find((building) => building.id === "landmark");
    expect(landmark).toMatchObject({
      isLandmark: true,
      height: 12,
      heightSource: "default",
    });
  });

  it("prefers a named Midtown landmark when available", () => {
    const features = [
      polygonAt(0, 0, 50, 50, { id: "nearby", name: "Nearby building" }),
      polygonAt(260, 200, 30, 30, { id: "named", name: "Bryant Park" }),
    ];
    expect(findFocusBuilding(features).properties.id).toBe("named");
  });
});
