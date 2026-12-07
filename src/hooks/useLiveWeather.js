import { useEffect, useState } from "react";

const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=40.7549&longitude=-73.984&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FNew_York";
const REFRESH_INTERVAL = 15 * 60 * 1000;

export default function useLiveWeather() {
  const [state, setState] = useState({
    loading: true,
    error: null,
    current: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const refresh = async () => {
      try {
        const response = await fetch(WEATHER_URL, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Open-Meteo weather request failed (${response.status})`);
        }

        const payload = await response.json();
        const current = payload.current;
        if (
          !current ||
          !Number.isFinite(current.temperature_2m) ||
          !Number.isFinite(current.weather_code) ||
          !current.time
        ) {
          throw new Error("Open-Meteo returned an incomplete current weather observation");
        }

        if (active) setState({ loading: false, error: null, current });
      } catch (error) {
        if (active && error.name !== "AbortError") {
          setState((previous) => ({
            ...previous,
            loading: false,
            error: error.message,
          }));
        }
      }
    };

    refresh();
    const timer = window.setInterval(refresh, REFRESH_INTERVAL);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return state;
}
