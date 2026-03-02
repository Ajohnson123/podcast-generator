import fs from "fs/promises";
import path from "path";
import { audioRoot, runsRoot } from "../common/paths.js";

async function ensureDirs() {
  await fs.mkdir(runsRoot, { recursive: true });
  await fs.mkdir(audioRoot, { recursive: true });
}

function runDir(runId) {
  return path.join(runsRoot, runId);
}

export async function createRunSkeleton(run) {
  await ensureDirs();
  const dir = runDir(run.id);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "run.json"), JSON.stringify(run, null, 2), "utf8");
}

export async function saveArtifact(runId, name, value) {
  await ensureDirs();
  const dir = runDir(runId);
  await fs.mkdir(dir, { recursive: true });
  const target = path.join(dir, `${name}.json`);
  await fs.writeFile(target, JSON.stringify(value, null, 2), "utf8");
}

export async function updateRun(runId, updater) {
  const dir = runDir(runId);
  const runPath = path.join(dir, "run.json");
  const raw = await fs.readFile(runPath, "utf8");
  const run = JSON.parse(raw);
  const next = updater(run);
  await fs.writeFile(runPath, JSON.stringify(next, null, 2), "utf8");
  return next;
}

export async function loadRun(runId) {
  const runPath = path.join(runDir(runId), "run.json");
  const raw = await fs.readFile(runPath, "utf8");
  return JSON.parse(raw);
}

export async function listRuns() {
  await ensureDirs();
  const entries = await fs.readdir(runsRoot, { withFileTypes: true });
  const summaries = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const run = await loadRun(entry.name);
      summaries.push({
        id: run.id,
        createdAt: run.createdAt,
        topic: run.options.topic,
        status: run.status,
        hasAudio: Boolean(run.audio?.path)
      });
    } catch {
      // Skip malformed runs.
    }
  }
  return summaries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

