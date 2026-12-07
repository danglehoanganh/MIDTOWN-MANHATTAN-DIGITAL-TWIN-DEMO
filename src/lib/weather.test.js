import { describe, expect, it } from "vitest";
import { getNewYorkHour, getWeatherDescription } from "./weather.js";

describe("live city data helpers", () => {
  it("maps Open-Meteo weather codes to clear labels", () => {
    expect(getWeatherDescription(0)).toBe("Clear sky");
    expect(getWeatherDescription(61)).toBe("Rain");
    expect(getWeatherDescription(95)).toBe("Thunderstorm");
    expect(getWeatherDescription(999)).toBe("Conditions unavailable");
  });

  it("uses New York local time rather than the browser timezone", () => {
    const date = new Date("2026-01-15T17:30:00.000Z");
    expect(getNewYorkHour(date)).toBe(12.5);
  });
});
