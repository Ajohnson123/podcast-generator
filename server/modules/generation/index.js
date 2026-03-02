import { createStructuredJson } from "../common/openai.js";

function summarizeSources(sources) {
  return sources.map((source) => ({
    id: source.id,
    title: source.title,
    type: source.type,
    url: source.url,
    text: source.text.slice(0, 2200)
  }));
}

const baseSystemPrompt = `
You are a podcast script writer.
Rules:
- Truth before voice: grounded claims first.
- Use plain language for a smart 5th grader.
- Include a hook in first 20 seconds.
- Add clear transitions and segment promises.
- Keep solo host script engaging and informative.
- If support is weak and citations are required, phrase as uncertain/speculative.
`;

export async function makeBeatSheet({ sources, options }) {
  const payload = {
    topic: options.topic,
    durationMin: options.durationMin,
    tone: options.tone,
    audienceLevel: options.audienceLevel,
    sources: summarizeSources(sources)
  };

  return createStructuredJson({
    system: baseSystemPrompt,
    user: `Build a beat sheet JSON for this episode request:\n${JSON.stringify(payload)}`,
    jsonSchema: {
      name: "beat_sheet",
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          coldOpenHook: { type: "string" },
          segmentPromises: {
            type: "array",
            items: { type: "string" }
          },
          segments: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                title: { type: "string" },
                targetMinutes: { type: "number" },
                keyPoints: { type: "array", items: { type: "string" } },
                plannedCallbacks: { type: "array", items: { type: "string" } }
              },
              required: ["title", "targetMinutes", "keyPoints", "plannedCallbacks"]
            }
          },
          recapTakeaway: { type: "string" }
        },
        required: ["coldOpenHook", "segmentPromises", "segments", "recapTakeaway"]
      }
    }
  });
}

export async function makeTranscript({ beatSheet, sources, options }) {
  const payload = {
    beatSheet,
    durationMin: options.durationMin,
    tone: options.tone,
    audienceLevel: options.audienceLevel,
    requireCitations: options.requireCitations,
    sources: summarizeSources(sources)
  };
  return createStructuredJson({
    system: baseSystemPrompt,
    user: `Write an episode transcript JSON:\n${JSON.stringify(payload)}`,
    jsonSchema: {
      name: "transcript",
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          fullText: { type: "string" },
          timestampBlocks: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                timestamp: { type: "string" },
                sectionTitle: { type: "string" },
                text: { type: "string" }
              },
              required: ["timestamp", "sectionTitle", "text"]
            }
          }
        },
        required: ["fullText", "timestampBlocks"]
      }
    }
  });
}

