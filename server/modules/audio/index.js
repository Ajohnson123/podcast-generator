import path from "path";
import { audioRoot } from "../common/paths.js";
import { renderSpeechToFile } from "../common/openai.js";

export function estimateTargetWordCount(durationMin) {
  const wordsPerMinute = 145;
  return Math.max(350, Math.round(durationMin * wordsPerMinute));
}

export function buildVoiceInstructions(options) {
  const style = options.voiceStyle || "neutral";
  const pace = options.voicePace ?? 1;
  const expressiveness = options.voiceExpressiveness ?? 0.5;
  return [
    "Read this as a solo podcast host.",
    `Style: ${style}.`,
    `Pace multiplier target: ${pace}.`,
    `Expressiveness level 0-1: ${expressiveness}.`,
    "Keep it engaging, warm, informative, and easy to follow."
  ].join(" ");
}

export async function renderTTS({ runId, transcript, options }) {
  const fileName = `${runId}.mp3`;
  const outputPath = path.join(audioRoot, fileName);
  await renderSpeechToFile({
    text: transcript.fullText,
    outputPath,
    voiceConfig: {
      voice: options.voice || undefined,
      instructions: buildVoiceInstructions(options)
    }
  });
  return {
    path: outputPath,
    url: `/audio/${fileName}`
  };
}

