import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "url";
import { runsRouter } from "./routes/runs.js";
import { SERVER_PORT } from "./modules/common/config.js";
import { audioRoot } from "./modules/common/paths.js";

dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)) });

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use("/audio", express.static(audioRoot));
app.use("/api/runs", runsRouter);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

app.listen(SERVER_PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Podcast generator server running on port ${SERVER_PORT}`);
});
