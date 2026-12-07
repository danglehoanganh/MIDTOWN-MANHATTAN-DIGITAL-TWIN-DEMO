import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { projectCoordinates } from "../lib/geo.js";

function makeRingPath(ring, path) {
  if (!Array.isArray(ring) || ring.length < 4) return false;
  const points = ring.map((coordinate) =>
    projectCoordinates(coordinate?.[0], coordinate?.[1]),
  );
  if (points.some((point) => !point)) return false;

  const isClosed =
    ring[0][0] === ring[ring.length - 1][0] &&
    ring[0][1] === ring[ring.length - 1][1];
  const count = isClosed ? points.length - 1 : points.length;
  if (count < 3) return false;

  path.moveTo(points[0].x, -points[0].z);
  for (let index = 1; index < count; index += 1) {
    path.lineTo(points[index].x, -points[index].z);
  }
  path.closePath();
  return true;
}

function createPolygonGeometry(coordinates, height) {
  if (!Array.isArray(coordinates) || !coordinates.length) return null;
  const shape = new THREE.Shape();
  if (!makeRingPath(coordinates[0], shape)) return null;

  for (const ring of coordinates.slice(1)) {
    const hole = new THREE.Path();
    if (makeRingPath(ring, hole)) shape.holes.push(hole);
  }

  try {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    geometry.computeVertexNormals();
    return geometry;
  } catch (error) {
    console.warn("Skipping an invalid building polygon:", error);
    return null;
  }
}

function getPolygons(building) {
  const coordinates = building.geometry?.coordinates;
  if (!Array.isArray(coordinates)) return [];
  if (building.geometry.type === "Polygon") return [coordinates];
  if (building.geometry.type === "MultiPolygon") {
    return coordinates.filter(Array.isArray);
  }
  return [];
}

export function createCityGeometry(buildings) {
  const geometryList = [];
  const ranges = [];
  let faceOffset = 0;
  let vertexOffset = 0;

  for (const building of buildings) {
    const polygonGeometries = getPolygons(building)
      .map((polygon) => createPolygonGeometry(polygon, building.height))
      .filter(Boolean);
    if (!polygonGeometries.length) continue;

    const geometry =
      polygonGeometries.length === 1
        ? polygonGeometries[0]
        : mergeGeometries(polygonGeometries, false);
    if (!geometry) continue;

    if (polygonGeometries.length > 1) {
      polygonGeometries.forEach((part) => part.dispose());
    }

    const positions = geometry.getAttribute("position");
    const colors = new Float32Array(positions.count * 3);
    const baseColor = building.isLandmark ? "#f5a94b" : "#748a96";
    const color = new THREE.Color(baseColor);
    for (let index = 0; index < positions.count; index += 1) {
      colors[index * 3] = color.r;
      colors[index * 3 + 1] = color.g;
      colors[index * 3 + 2] = color.b;
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const faceCount = (geometry.index?.count ?? positions.count) / 3;
    ranges.push({
      id: building.id,
      startFace: faceOffset,
      endFace: faceOffset + faceCount,
      startVertex: vertexOffset,
      endVertex: vertexOffset + positions.count,
      baseColor,
      isLandmark: building.isLandmark,
    });
    faceOffset += faceCount;
    vertexOffset += positions.count;
    geometryList.push(geometry);
  }

  if (!geometryList.length) {
    throw new Error("No valid building footprints were found in the GeoJSON.");
  }

  const merged = mergeGeometries(geometryList, false);
  geometryList.forEach((geometry) => geometry.dispose());
  if (!merged) throw new Error("Building footprints could not be merged.");

  return { geometry: merged, ranges };
}

export function getBuildingForFace(ranges, faceIndex) {
  return ranges.find(
    (range) => faceIndex >= range.startFace && faceIndex < range.endFace,
  )?.id;
}
