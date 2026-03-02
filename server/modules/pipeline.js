import { randomUUID } from "crypto";
import { makeBeatSheet, makeTranscript } from "./generation/index.js";
import { buildSourcePack } from "./retrieval/index.js";
import { makeReceiptsReport } from "./audit/index.js";
import { renderTTS } from "./audio/index.js";
import { createRunSkeleton, saveArtifact, updateRun } from "./storage/index.js";
import { emitRunEvent } from "./common/events.js";
import { nowIso } from "./common/text.js";

const STEPS = ["source_pack", "beat_sheet", "transcript", "receipts", "audio"];

function createInitialRun(input) {
  const id = randomUUID();
  return {
    id,
    createdAt: nowIso(),
    status: "running",
    options: input.options,
    inputs: {
      topic: input.topic || "",
      notesText: input.notesText || "",
      urlsText: input.urlsText || ""
    },
    sources: [],
    beatSheet: null,
    transcript: null,
    receipts: [],
    audio: null,
    steps: STEPS.map((name) => ({ name, status: "pending", startedAt: null, endedAt: null })),
    logs: []
  };
}

function appendLog(run, step, level, message) {
  return {
    ...run,
    logs: [...run.logs, { step, level, message, ts: nowIso() }]
  };
}

async function markStep(runId, stepName, status, extra = {}) {
  return updateRun(runId, (run) => {
    const nextSteps = run.steps.map((step) => {
      if (step.name !== stepName) return step;
      const base = { ...step, status, ...extra };
      if (status === "running") base.startedAt = nowIso();
      if (status === "done" || status === "failed") base.endedAt = nowIso();
      return base;
    });
    return { ...run, steps: nextSteps };
  });
}

async function logAndEmit(runId, step, level, message) {
  await updateRun(runId, (run) => appendLog(run, step, level, message));
  emitRunEvent(runId, "progress", { step, level, message, ts: nowIso() });
}

export async function createRun(input) {
  const run = createInitialRun(input);
  await createRunSkeleton(run);
  return run;
}

export async function executeRun(run) {
  const runId = run.id;
  emitRunEvent(runId, "started", { runId, ts: nowIso() });
  try {
    await markStep(runId, "source_pack", "running");
    await logAndEmit(runId, "source_pack", "info", "Building source pack from notes and URLs.");
    const sources = await buildSourcePack(
      {
        topic: run.inputs.topic,
        notesText: run.inputs.notesText,
        urlsText: run.inputs.urlsText
      },
      run.options
    );
    await saveArtifact(runId, "sources", sources);
    await updateRun(runId, (current) => ({ ...current, sources }));
    await markStep(runId, "source_pack", "done");

    await markStep(runId, "beat_sheet", "running");
    await logAndEmit(runId, "beat_sheet", "info", "Generating beat sheet.");
    const beatSheet = await makeBeatSheet({ sources, options: run.options });
    await saveArtifact(runId, "beatSheet", beatSheet);
    await updateRun(runId, (current) => ({ ...current, beatSheet }));
    await markStep(runId, "beat_sheet", "done");

    await markStep(runId, "transcript", "running");
    await logAndEmit(runId, "transcript", "info", "Writing full transcript with timestamps.");
    const transcript = await makeTranscript({ beatSheet, sources, options: run.options });
    await saveArtifact(runId, "transcript", transcript);
    await updateRun(runId, (current) => ({ ...current, transcript }));
    await markStep(runId, "transcript", "done");

    await markStep(runId, "receipts", "running");
    await logAndEmit(runId, "receipts", "info", "Auditing claims and mapping receipts.");
    const receipts = await makeReceiptsReport({
      transcript,
      sources,
      requireCitations: run.options.requireCitations
    });
    await saveArtifact(runId, "receipts", receipts);
    await updateRun(runId, (current) => ({ ...current, receipts }));
    await markStep(runId, "receipts", "done");

    await markStep(runId, "audio", "running");
    await logAndEmit(runId, "audio", "info", "Rendering single-voice audio.");
    const audio = await renderTTS({
      runId,
      transcript,
      options: run.options
    });
    await saveArtifact(runId, "audio", audio);
    await updateRun(runId, (current) => ({ ...current, audio }));
    await markStep(runId, "audio", "done");

    await updateRun(runId, (current) => ({
      ...current,
      status: "completed",
      completedAt: nowIso()
    }));
    emitRunEvent(runId, "completed", { runId, ts: nowIso() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown run failure";
    await updateRun(runId, (current) => ({
      ...current,
      status: "failed",
      error: message,
      completedAt: nowIso(),
      logs: [...current.logs, { step: "pipeline", level: "error", message, ts: nowIso() }]
    }));
    emitRunEvent(runId, "failed", { runId, message, ts: nowIso() });
  }
}

