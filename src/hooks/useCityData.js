import { useEffect, useState } from "react";

export default function useCityData() {
  const [state, setState] = useState({
    loading: true,
    error: null,
    buildings: [],
    isMock: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/buildings.geojson", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Building data request failed (${response.status})`);
        }
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data.features)) {
          throw new Error("Building data is not a GeoJSON FeatureCollection");
        }
        setState({
          loading: false,
          error: null,
          buildings: data.features,
          isMock: data.source !== "openstreetmap",
        });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setState({
            loading: false,
            error: error.message,
            buildings: [],
            isMock: false,
          });
        }
      });

    return () => controller.abort();
  }, []);

  return state;
}
