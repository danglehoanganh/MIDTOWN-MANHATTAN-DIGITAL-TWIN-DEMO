import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("/node_modules/")) return undefined;
          if (
            id.includes("/three/") ||
            id.includes("/@react-three/")
          ) {
            return "scene-vendor";
          }
          if (
            id.includes("/recharts/") ||
            id.includes("/d3-")
          ) {
            return "charts-vendor";
          }
          if (
            id.includes("/antd/") ||
            id.includes("/@ant-design/") ||
            id.includes("/@rc-component/") ||
            id.includes("/rc-")
          ) {
            return "antd-vendor";
          }
          if (
            id.includes("/react/") ||
            id.includes("/react-dom/") ||
            id.includes("/scheduler/")
          ) {
            return "react-vendor";
          }
          return undefined;
        },
      },
    },
  },
});
