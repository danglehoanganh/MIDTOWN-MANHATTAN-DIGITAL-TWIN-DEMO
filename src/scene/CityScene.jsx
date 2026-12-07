import { Component, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { createCityGeometry, getBuildingForFace } from "./buildingGeometry.js";
import { projectCoordinates } from "../lib/geo.js";

class SceneErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Unable to render the city scene:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="scene-loading" role="alert">
          The 3D scene could not be rendered. Check the building GeoJSON geometry.
        </div>
      );
    }
    return this.props.children;
  }
}

function BuildingMesh({ buildings, selectedId, isNight, onSelect }) {
  const scene = useMemo(() => createCityGeometry(buildings), [buildings]);

  useEffect(() => {
    const colorAttribute = scene.geometry.getAttribute("color");
    const color = new THREE.Color();
    for (const range of scene.ranges) {
      if (range.id === selectedId) color.set("#f4c95d");
      else if (range.isLandmark) color.set("#de9c3f");
      else color.set(isNight ? "#53677a" : range.baseColor);

      for (let index = range.startVertex; index < range.endVertex; index += 1) {
        colorAttribute.setXYZ(index, color.r, color.g, color.b);
      }
    }
    colorAttribute.needsUpdate = true;
  }, [scene, selectedId, isNight]);

  useEffect(() => () => scene.geometry.dispose(), [scene]);

  return (
    <mesh
      geometry={scene.geometry}
      castShadow={false}
      receiveShadow={false}
      onPointerOver={() => {
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
      onClick={(event) => {
        if (event.faceIndex == null) return;
        const id = getBuildingForFace(scene.ranges, event.faceIndex);
        if (id) {
          event.stopPropagation();
          onSelect(id);
        }
      }}
    >
      <meshStandardMaterial
        vertexColors
        roughness={0.78}
        metalness={0.06}
        emissive={isNight ? "#15263a" : "#000000"}
        emissiveIntensity={isNight ? 0.45 : 0}
      />
    </mesh>
  );
}

function BuildingWindows({ buildings, visible }) {
  const meshRef = useRef();
  const matrices = useMemo(() => {
    const transforms = [];
    const object = new THREE.Object3D();

    for (const building of buildings) {
      const polygon =
        building.geometry.type === "Polygon"
          ? building.geometry.coordinates[0]
          : building.geometry.coordinates[0]?.[0];
      if (!polygon?.length) continue;

      const points = polygon
        .map((coordinate) =>
          projectCoordinates(coordinate?.[0], coordinate?.[1]),
        )
        .filter(Boolean);
      if (!points.length) continue;
      const minX = Math.min(...points.map((point) => point.x));
      const maxX = Math.max(...points.map((point) => point.x));
      const minZ = Math.min(...points.map((point) => point.z));
      const maxZ = Math.max(...points.map((point) => point.z));
      const floors = Math.min(12, Math.max(1, Math.floor(building.height / 4)));
      const columns = Math.min(8, Math.max(1, Math.floor(Math.max(maxX - minX, maxZ - minZ) / 7)));

      for (let floor = 0; floor < floors; floor += 1) {
        const y = 2.2 + floor * Math.min(3.2, building.height / floors);
        for (let column = 0; column < columns; column += 1) {
          const progress = (column + 1) / (columns + 1);
          object.position.set(maxX + 0.12, y, minZ + (maxZ - minZ) * progress);
          object.scale.set(0.18, 0.75, 1.25);
          object.updateMatrix();
          transforms.push(object.matrix.clone());
          object.position.set(minX - 0.12, y, minZ + (maxZ - minZ) * progress);
          object.updateMatrix();
          transforms.push(object.matrix.clone());
        }
      }
    }
    return transforms;
  }, [buildings]);

  useEffect(() => {
    if (!meshRef.current) return;
    matrices.forEach((matrix, index) => meshRef.current.setMatrixAt(index, matrix));
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);

  if (!matrices.length) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, matrices.length]}
      visible={visible}
      frustumCulled={false}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        color="#ffbd72"
        emissive="#ff9d4c"
        emissiveIntensity={1.4}
        toneMapped={false}
      />
    </instancedMesh>
  );
}

function Roads({ visible, isNight }) {
  const geometry = useMemo(() => {
    const positions = [];
    for (const z of [-420, -280, -140, 0, 140, 280, 420]) {
      positions.push(-540, 0.04, z, 540, 0.04, z);
    }
    for (const x of [-420, -280, -140, 0, 140, 280, 420]) {
      positions.push(x, 0.04, -540, x, 0.04, 540);
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return result;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry} visible={visible}>
      <lineBasicMaterial color={isNight ? "#b1c7d6" : "#97a9ad"} transparent opacity={0.68} />
    </lineSegments>
  );
}

function EventTraffic({ active }) {
  const mesh = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lanePositions = useMemo(
    () => [-360, -120, 120, 360].flatMap((z) => Array.from({ length: 6 }, (_, index) => z)),
    [],
  );

  useFrame(({ clock }) => {
    if (!mesh.current || !active) return;
    const elapsed = clock.getElapsedTime();
    lanePositions.forEach((z, index) => {
      const direction = index < 6 || (index >= 12 && index < 18) ? 1 : -1;
      const progress = (elapsed * 10 + (index % 6) * 160) % 960;
      dummy.position.set(direction > 0 ? -480 + progress : 480 - progress, 1.2, z);
      dummy.rotation.set(0, direction < 0 ? Math.PI : 0, 0);
      dummy.scale.set(3.2, 1.2, 1.6);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, lanePositions.length]}
      visible={active}
      frustumCulled={false}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#ff715b" emissive="#e34836" emissiveIntensity={1.1} />
    </instancedMesh>
  );
}

function CityLabels({ buildings, selectedId, visible }) {
  const landmark = buildings.find((building) => building.isLandmark);
  const selected = buildings.find((building) => building.id === selectedId);
  const labels = [
    {
      id: "midtown-landmark-label",
      name: landmark?.name ?? "Midtown Manhattan",
      x: landmark?.position.x ?? 0,
      z: landmark?.position.z ?? 0,
      height: (landmark?.height ?? 12) + 3,
      landmark: true,
    },
    ...(selected && !selected.isLandmark
      ? [
          {
            id: selected.id,
            name: selected.name,
            x: selected.position.x,
            z: selected.position.z,
            height: selected.height + 3,
          },
        ]
      : []),
  ];

  if (!visible) return null;
  return labels.map((label) => (
    <Html key={label.id} position={[label.x, label.height, label.z]} center distanceFactor={95}>
      <div className={`map-label${label.landmark ? " map-label--landmark" : ""}`}>
        <span className="map-label__dot" />
        {label.name}
        {label.landmark && <small>Midtown, New York</small>}
      </div>
    </Html>
  ));
}

function CameraFlight({ buildings, selectedId, controlsRef }) {
  const { camera } = useThree();
  const flight = useRef(null);

  useEffect(() => {
    if (!selectedId) return;
    const building = buildings.find((item) => item.id === selectedId);
    if (!building) return;
    const target = new THREE.Vector3(
      building.position.x,
      Math.max(4, building.height * 0.35),
      building.position.z,
    );
    flight.current = {
      target,
      position: new THREE.Vector3(
        target.x + 95,
        target.y + Math.max(65, building.height + 45),
        target.z + 115,
      ),
    };
  }, [buildings, selectedId]);

  useFrame((_, delta) => {
    if (!flight.current || !controlsRef.current) return;
    const factor = 1 - Math.exp(-delta * 1.8);
    camera.position.lerp(flight.current.position, factor);
    controlsRef.current.target.lerp(flight.current.target, factor);
    controlsRef.current.update();
    if (camera.position.distanceTo(flight.current.position) < 0.8) {
      flight.current = null;
    }
  });

  return null;
}

function FitCityCamera({ buildings, controlsRef, fitKey }) {
  const { camera, size } = useThree();

  useEffect(() => {
    const bounds = new THREE.Box3();
    const point = new THREE.Vector3();

    for (const building of buildings) {
      const polygons =
        building.geometry.type === "Polygon"
          ? [building.geometry.coordinates]
          : building.geometry.type === "MultiPolygon"
            ? building.geometry.coordinates
            : [];
      for (const polygon of polygons) {
        const outerRing = polygon?.[0];
        if (!Array.isArray(outerRing)) continue;
        for (const coordinate of outerRing) {
          const projected = projectCoordinates(coordinate?.[0], coordinate?.[1]);
          if (!projected) continue;
          bounds.expandByPoint(point.set(projected.x, 0, projected.z));
          bounds.expandByPoint(point.set(projected.x, building.height, projected.z));
        }
      }
    }

    if (bounds.isEmpty()) return;

    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const aspect = size.width / Math.max(size.height, 1);
    const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * aspect);
    const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov);
    const distance = (sphere.radius * 1.18) / Math.sin(limitingHalfFov);
    const viewDirection = new THREE.Vector3(1, 1.5, 1).normalize();

    camera.position.copy(sphere.center).addScaledVector(viewDirection, distance);
    camera.lookAt(sphere.center);
    camera.updateProjectionMatrix();
    if (controlsRef.current) {
      controlsRef.current.target.copy(sphere.center);
      controlsRef.current.update();
    }
  }, [buildings, camera, controlsRef, fitKey, size.height, size.width]);

  return null;
}

function SceneContents({
  buildings,
  selectedId,
  onSelect,
  layers,
  isNight,
  rushHour,
  controlsRef,
  fitKey,
}) {
  return (
    <>
      <color attach="background" args={[isNight ? "#0a1422" : "#b9d1d8"]} />
      <fog attach="fog" args={[isNight ? "#0a1422" : "#b9d1d8", 4200, 9000]} />
      <ambientLight intensity={isNight ? 0.5 : 1.25} color={isNight ? "#9ab4dc" : "#ffffff"} />
      <directionalLight
        position={[-250, 480, 210]}
        intensity={isNight ? 0.8 : 2}
        color={isNight ? "#9eb8ff" : "#fff3df"}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]} receiveShadow={false}>
        <planeGeometry args={[1200, 1200]} />
        <meshStandardMaterial color={isNight ? "#172431" : "#d9dfd9"} roughness={1} />
      </mesh>
      <gridHelper
        args={[1100, 22, isNight ? "#344858" : "#b8c5c4", isNight ? "#253744" : "#cbd2ce"]}
        position={[0, -0.18, 0]}
      />

      {layers.water && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-540, -0.12, 0]}>
            <planeGeometry args={[150, 1000]} />
            <meshStandardMaterial
              color={isNight ? "#12384a" : "#71b5c5"}
              transparent
              opacity={0.88}
              roughness={0.65}
            />
          </mesh>
          {layers.labels && (
            <Html position={[-540, 1, -455]} center distanceFactor={115}>
              <div className="map-label map-label--context">Hudson River · illustrative</div>
            </Html>
          )}
        </>
      )}
      <Roads visible={layers.roads} isNight={isNight} />

      {layers.buildings && (
        <BuildingMesh
          buildings={buildings}
          selectedId={selectedId}
          isNight={isNight}
          onSelect={onSelect}
        />
      )}
      <FitCityCamera
        buildings={buildings}
        controlsRef={controlsRef}
        fitKey={fitKey}
      />
      {layers.buildings && (
        <BuildingWindows buildings={buildings} visible={isNight} />
      )}
      <EventTraffic active={rushHour && layers.roads} />
      {layers.labels && <CityLabels buildings={buildings} selectedId={selectedId} visible />}
      <CameraFlight buildings={buildings} selectedId={selectedId} controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={35}
        maxDistance={6000}
        maxPolarAngle={Math.PI / 2.02}
        target={[0, 0, 0]}
      />
    </>
  );
}

export default function CityScene({
  buildings,
  selectedId,
  onSelect,
  layers,
  isNight,
  rushHour,
  fitKey,
}) {
  const controlsRef = useRef();
  return (
    <SceneErrorBoundary>
      <Canvas
        className="city-canvas-wrapper"
        dpr={[1, 1.5]}
        camera={{ position: [900, 1400, 900], fov: 42, near: 0.1, far: 10000 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <SceneContents
          buildings={buildings}
          selectedId={selectedId}
          onSelect={onSelect}
          layers={layers}
          isNight={isNight}
          rushHour={rushHour}
          controlsRef={controlsRef}
          fitKey={fitKey}
        />
      </Canvas>
    </SceneErrorBoundary>
  );
}
