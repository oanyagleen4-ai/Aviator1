// Render production entrypoint.
// Serves the betfity static site and mounts the api-server at /api.
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

process.env.EMBEDDED = "1";
const apiAppModule = await import(
  path.join(repoRoot, "artifacts/api-server/dist/index.mjs")
).catch((err) => {
  console.error("Failed to load api-server bundle:", err);
  process.exit(1);
});

const apiApp = apiAppModule.default ?? apiAppModule.app;
if (!apiApp) {
  console.error(
    "api-server bundle did not export a default Express app. Got:",
    Object.keys(apiAppModule),
  );
  process.exit(1);
}

const server = express();
server.set("trust proxy", 1);

// Mount the API
server.use(apiApp);

// Serve the built frontend
const distDir = path.join(repoRoot, "artifacts/betfity/dist");
if (!existsSync(distDir)) {
  console.error(`Frontend build not found at ${distDir}.`);
  process.exit(1);
}
server.use(express.static(distDir, { index: false }));

// SPA fallback for client-side routes
server.get("*", (_req, res) => {
  res.sendFile(path.join(distDir, "index.html"));
});

const port = Number(process.env.PORT) || 10000;
server.listen(port, "0.0.0.0", () => {
  console.log(`BETFITY listening on port ${port}`);
});
