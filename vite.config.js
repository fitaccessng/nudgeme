import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function forwardDashboardRequests(proxy) {
  proxy.on("proxyReq", (proxyReq, request) => {
    if (!request.url?.startsWith("/api/public/site/")) proxyReq.removeHeader("origin");
  });
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": { target: "http://127.0.0.1:3000", configure: forwardDashboardRequests },
      "/health": { target: "http://127.0.0.1:3000" },
      "/widget.js": { target: "http://127.0.0.1:3000" },
      "/widget.css": { target: "http://127.0.0.1:3000" },
    },
  },
});