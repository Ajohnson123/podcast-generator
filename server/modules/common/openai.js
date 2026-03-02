import {
  OPENAI_API_KEY,
  OPENAI_BASE_URL,
  OPENAI_TEXT_MODEL,
  OPENAI_TTS_MODEL,
  OPENAI_TTS_VOICE
} from "./config.js";

function requireApiKey() {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is missing. Set it in server/.env.");
  }
}

export async function createStructuredJson({ system, user, jsonSchema, model = OPENAI_TEXT_MODEL }) {
  requireApiKey();
  const response = await fetch(`${OPENAI_BASE_URL}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model,
      input: [
        { role: "system", content: system },
        { role: "user", content: user }
      ],
      text: {
        format: {
          type: "json_schema",
          name: jsonSchema.name,
          strict: true,
          schema: jsonSchema.schema
        }
      }
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI text generation failed: ${response.status} ${body}`);
  }

  const data = await response.json();
  const outputText = data?.output_text || "";
  if (!outputText) {
    throw new Error("OpenAI text generation returned empty output.");
  }
  return JSON.parse(outputText);
}

export async function renderSpeechToFile({ text, outputPath, voiceConfig = {} }) {
  requireApiKey();
  const voice = voiceConfig.voice || OPENAI_TTS_VOICE;
  const response = await fetch(`${OPENAI_BASE_URL}/audio/speech`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_TTS_MODEL,
      voice,
      input: text,
      instructions: voiceConfig.instructions || ""
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI TTS failed: ${response.status} ${body}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const fs = await import("fs/promises");
  await fs.writeFile(outputPath, Buffer.from(arrayBuffer));
}
