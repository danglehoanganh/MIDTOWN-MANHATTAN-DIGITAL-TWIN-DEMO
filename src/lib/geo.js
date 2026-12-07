export const CENTER = { lat: 40.7549, lon: -73.984 };
export const BOUNDS = {
  west: -73.9894,
  south: 40.7504,
  east: -73.9786,
  north: 40.7594,
};

export function projectCoordinates(lon, lat) {
  const latitude = Number(lat);
  const longitude = Number(lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  const latitudeRadians = (CENTER.lat * Math.PI) / 180;
  return {
    x: (longitude - CENTER.lon) * 111320 * Math.cos(latitudeRadians),
    z: -(latitude - CENTER.lat) * 110540,
  };
}

export function getBuildingHeight(feature) {
  const properties = feature?.properties ?? {};
  const height = Number.parseFloat(properties.height);
  if (Number.isFinite(height) && height > 0 && height <= 600) {
    return {
      height,
      source: properties.height_source === "approximate" ? "approximate" : "data",
    };
  }

  const floors = Number.parseFloat(
    properties.num_floors ?? properties["building:levels"],
  );
  if (Number.isFinite(floors) && floors > 0 && floors <= 100) {
    return { height: floors * 3, source: "floors" };
  }

  return { height: 12, source: "default" };
}

export function getFootprintArea(feature) {
  const geometry = feature?.geometry;
  if (!geometry || !Array.isArray(geometry.coordinates)) return 0;
  const polygons =
    geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.type === "MultiPolygon"
        ? geometry.coordinates
        : [];

  return polygons.reduce((total, polygon) => {
    const ring = polygon?.[0];
    if (!Array.isArray(ring) || ring.length < 4) return total;

    let twiceArea = 0;
    for (let index = 0; index < ring.length; index += 1) {
      const current = projectCoordinates(ring[index]?.[0], ring[index]?.[1]);
      const next = projectCoordinates(
        ring[(index + 1) % ring.length]?.[0],
        ring[(index + 1) % ring.length]?.[1],
      );
      if (!current || !next) return total;
      twiceArea += current.x * next.z - next.x * current.z;
    }
    return total + Math.abs(twiceArea / 2);
  }, 0);
}

function getFeaturePosition(feature) {
  const geometry = feature?.geometry;
  if (!Array.isArray(geometry?.coordinates)) return { x: 0, z: 0 };
  const polygons =
    geometry?.type === "Polygon"
      ? [geometry.coordinates]
      : geometry?.type === "MultiPolygon"
        ? geometry.coordinates
        : [];
  const ring = polygons[0]?.[0];
  if (!Array.isArray(ring) || !ring.length) return { x: 0, z: 0 };

  const points = ring
    .map((coordinate) =>
      projectCoordinates(coordinate?.[0], coordinate?.[1]),
    )
    .filter(Boolean);
  if (!points.length) return { x: 0, z: 0 };

  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    z: points.reduce((sum, point) => sum + point.z, 0) / points.length,
  };
}

function isWithinCenter(feature, radiusMeters = 120) {
  const geometry = feature?.geometry;
  if (!Array.isArray(geometry?.coordinates)) return false;
  const polygons =
    geometry?.type === "Polygon"
      ? [geometry.coordinates]
      : geometry?.type === "MultiPolygon"
        ? geometry.coordinates
        : [];
  const coordinates = polygons.flatMap((polygon) => polygon?.[0] ?? []);
  if (!coordinates.length) return false;

  return coordinates.some((coordinate) => {
    const point = projectCoordinates(coordinate?.[0], coordinate?.[1]);
    return point && Math.hypot(point.x, point.z) <= radiusMeters;
  });
}

export function findFocusBuilding(features) {
  const candidates = features.filter((feature) => {
    const geometry = feature?.geometry;
    if (feature?.properties?.["building:part"]) return false;
    if (
      !["Polygon", "MultiPolygon"].includes(geometry?.type) ||
      !Array.isArray(geometry.coordinates)
    ) {
      return false;
    }

    const polygons =
      geometry.type === "Polygon"
        ? [geometry.coordinates]
        : geometry.coordinates;
    return polygons.some(
      (polygon) => Array.isArray(polygon?.[0]) && polygon[0].length >= 4,
    );
  });
  const named = candidates
    .filter((feature) =>
      /times\s*square|bryant\s*park|rockefeller\s*center|salesforce\s*tower/i.test(
        `${feature?.properties?.name ?? ""} ${feature?.properties?.official_name ?? ""}`,
      ),
    )
    .sort((left, right) => {
      const leftPosition = getFeaturePosition(left);
      const rightPosition = getFeaturePosition(right);
      return (
        Math.hypot(leftPosition.x, leftPosition.z) -
        Math.hypot(rightPosition.x, rightPosition.z)
      );
    })[0];
  if (named) return named;

  return candidates
    .filter((feature) => isWithinCenter(feature, 100))
    .sort((left, right) => getFootprintArea(right) - getFootprintArea(left))[0];
}

export function normalizeBuildings(features) {
  const focusBuilding = findFocusBuilding(features);
  return features
    .map((feature, index) => {
      const geometry = feature?.geometry;
      if (
        !geometry ||
        !["Polygon", "MultiPolygon"].includes(geometry.type) ||
        !Array.isArray(geometry.coordinates) ||
        !geometry.coordinates.length
      ) {
        return null;
      }

      const properties = feature.properties ?? {};
      if (properties["building:part"]) return null;
      const id = String(properties.id ?? feature.id ?? `building-${index}`);
      const isLandmark = feature === focusBuilding;
      const { height, source } = getBuildingHeight(feature);

      return {
        ...feature,
        id,
        name: properties.name ?? `Building ${id}`,
        height,
        heightSource: source,
        isLandmark,
        position: getFeaturePosition(feature),
        properties,
      };
    })
    .filter(Boolean);
}
