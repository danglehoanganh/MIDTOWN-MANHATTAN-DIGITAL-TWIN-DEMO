import { describe, expect, it } from "vitest";
import { getSimulatedHistory, getSimulatedMetrics } from "./simulate.js";

const building = {
  id: "test-building",
  height: 30,
  position: { x: 120, z: 40 },
  isLandmark: false,
};

describe("simulated metrics", () => {
  it("is deterministic for a building and hour", () => {
    expect(getSimulatedMetrics(building, 12.5)).toEqual(
      getSimulatedMetrics(building, 12.5),
    );
  });

  it("keeps all generated metrics within sensible demo ranges", () => {
    const metrics = getSimulatedMetrics(building, 18, true);
    expect(metrics.electricity).toBeGreaterThan(0);
    expect(metrics.water).toBeGreaterThan(0);
    expect(metrics.temperature).toBeGreaterThanOrEqual(19);
    expect(metrics.temperature).toBeLessThanOrEqual(27);
    expect(metrics.occupancy).toBeGreaterThanOrEqual(0);
    expect(metrics.occupancy).toBeLessThanOrEqual(99);
  });

  it("raises landmark and nearby electricity in the simulated rush-hour scenario", () => {
    const landmark = { ...building, id: "landmark", position: { x: 0, z: 0 }, isLandmark: true };
    const baseline = getSimulatedMetrics(landmark, 19, false);
    const rushHour = getSimulatedMetrics(landmark, 19, true);
    expect(rushHour.electricity).toBeGreaterThan(baseline.electricity);

    const nearby = getSimulatedMetrics(building, 19, true);
    expect(nearby.electricity).toBeGreaterThan(
      getSimulatedMetrics(building, 19, false).electricity,
    );
  });

  it("returns 24 hourly samples", () => {
    expect(getSimulatedHistory(building, 0)).toHaveLength(24);
  });
});
