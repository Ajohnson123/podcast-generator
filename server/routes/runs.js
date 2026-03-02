import express from "express";
import { createRun, executeRun } from "../modules/pipeline.js";
import { listRuns, loadRun } from "../modules/storage/index.js";
import { subscribeToRun } from "../modules/common/events.js";
import { validateRunInput } from "../modules/common/validation.js";

export const runsRouter = express.Router();

runsRouter.post("/", async (req, res) => {
  const payload = req.body || {};
  const errors = validateRunInput(payload);
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation failed", details: errors });
  }

  const run = await createRun(payload);
  executeRun(run);
  return res.status(202).json({
    runId: run.id,
    streamUrl: `/api/runs/${run.id}/stream`
  });
});

runsRouter.get("/", async (_req, res) => {
  const runs = await listRuns();
  res.json({ runs });
});

runsRouter.get("/:runId", async (req, res) => {
  try {
    const run = await loadRun(req.params.runId);
    res.json(run);
  } catch {
    res.status(404).json({ error: "Run not found" });
  }
});

runsRouter.get("/:runId/stream", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const unsubscribe = subscribeToRun(req.params.runId, res);
  res.write(`event: connected\n`);
  res.write(`data: ${JSON.stringify({ runId: req.params.runId })}\n\n`);
  req.on("close", () => {
    unsubscribe();
  });
});

