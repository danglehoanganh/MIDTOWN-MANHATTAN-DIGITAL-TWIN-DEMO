function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededValue(id, salt = "") {
  let value = hashString(`${id}:${salt}`);
  value = (value ^ (value >>> 16)) * 0x45d9f3b;
  value = (value ^ (value >>> 16)) * 0x45d9f3b;
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function dailyCurve(hour) {
  return 0.72 + 0.2 * Math.sin(((hour - 8) / 24) * Math.PI * 2);
}

export function getSimulatedMetrics(building, hour, rushHour = false) {
  const variation = seededValue(building.id);
  const curve = dailyCurve(hour);
  const eventProximity = Math.max(
    0,
    1 - Math.hypot(building.position?.x ?? 0, building.position?.z ?? 0) / 500,
  );
  const landmarkBoost = building.isLandmark ? 1 : eventProximity;
  const trafficBoost = rushHour ? landmarkBoost : 0;

  const electricity =
    (18 + variation * 82) * curve +
    (building.isLandmark ? 30 : 0) +
    trafficBoost * (building.isLandmark ? 260 : 65);
  const water = (0.25 + seededValue(building.id, "water") * 1.8) * curve;
  const temperature =
    20 + seededValue(building.id, "temperature") * 5 + Math.sin((hour / 24) * Math.PI * 2);
  const occupancy = Math.min(
    99,
    Math.round(18 + seededValue(building.id, "occupancy") * 65 + trafficBoost * 18),
  );

  return {
    electricity: Number(electricity.toFixed(1)),
    water: Number(water.toFixed(2)),
    temperature: Number(temperature.toFixed(1)),
    occupancy,
  };
}

export function getSimulatedHistory(building, hour, rushHour = false) {
  return Array.from({ length: 24 }, (_, index) => {
    const sampleHour = (hour - 23 + index + 24) % 24;
    const metrics = getSimulatedMetrics(building, sampleHour, rushHour);
    return {
      hour: `${String(Math.floor(sampleHour)).padStart(2, "0")}:00`,
      electricity: metrics.electricity,
      temperature: metrics.temperature,
    };
  });
}
