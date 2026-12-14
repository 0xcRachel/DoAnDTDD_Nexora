import { vitePlugin as remix } from "@remix-run/dev";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
const REVERB_ORIGIN = process.env.REVERB_ORIGIN ?? "http://127.0.0.1:8080";

export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: API_ORIGIN, changeOrigin: false },
      "/sanctum": { target: API_ORIGIN, changeOrigin: false },
      "/broadcasting": { target: API_ORIGIN, changeOrigin: false },
      "/storage": { target: API_ORIGIN, changeOrigin: false },
      "/reverb": {
        target: REVERB_ORIGIN,
        changeOrigin: false,
        ws: true,
        rewrite: (path) => path.replace(/^\/reverb/, ""),
      },
    },
  },
  plugins: [
    remix({
      future: {
        v3_fetcherPersist: true,
        v3_relativeSplatPath: true,
        v3_throwAbortReason: true,
        v3_singleFetch: true,
        v3_lazyRouteDiscovery: true,
      },
    }),
    tsconfigPaths(),
  ],
});
