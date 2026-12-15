import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig((_env) => {
  const isCapacitorBuild = process.env.CAPACITOR_BUILD === "true";

  return {
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ["react", "react-dom", "react-router-dom"],
            motion: ["framer-motion"],
            query: ["@tanstack/react-query"],
          },
        },
      },
    },
    server: {
      host: "::",
      port: 8080,
      hmr: { overlay: false },
      proxy: {
        "/api": {
          target: process.env.VITE_PROXY_TARGET || "http://localhost:8000",
          changeOrigin: true,
        },
      },
    },
    plugins: [
      react(),
      !isCapacitorBuild &&
        VitePWA({
          registerType: "autoUpdate",
          workbox: {
            navigateFallback: "/index.html",
            navigateFallbackDenylist: [/^\/api/],
            globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
            runtimeCaching: [
              {
                urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
                handler: "CacheFirst",
                options: { cacheName: "google-fonts", expiration: { maxEntries: 20, maxAgeSeconds: 31_536_000 } },
              },
            ],
          },
          manifest: {
            name: "House of Ravana",
            short_name: "House of Ravana",
            description: "Privacy-first social platform with multilingual support and Cassie AI",
            start_url: "/",
            display: "standalone",
            background_color: "#0a0c10",
            theme_color: "#0a0c10",
            orientation: "portrait-primary",
            icons: [
              { src: "/android-chrome-192x192.svg", sizes: "192x192", type: "image/svg+xml" },
              { src: "/android-chrome-512x512.svg", sizes: "512x512", type: "image/svg+xml", purpose: "maskable" },
            ],
          },
        }),
    ].filter(Boolean),
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  };
});
