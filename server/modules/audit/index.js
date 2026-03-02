import { createStructuredJson } from "../common/openai.js";

function summarizeSources(sources) {
  return sources.map((source) => ({
    id: source.id,
    title: source.title,
    url: source.url,
    text: source.text.slice(0, 2200)
  }));
}

export async function extractClaims({ transcript }) {
  const payload = {
    transcript: transcript.fullText.slice(0, 25000)
  };
  const result = await createStructuredJson({
    system: "Extract non-trivial factual claims from the podcast transcript.",
    user: JSON.stringify(payload),
    jsonSchema: {
      name: "claims",
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          claims: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["claims"]
      }
    }
  });
  return result.claims;
}

export async function mapClaimsToSources({ claims, sources, requireCitations }) {
  const payload = {
    claims,
    sources: summarizeSources(sources),
    requireCitations
  };

  const result = await createStructuredJson({
    system: `
Map claims to sources.
Labels:
- supported: has direct supporting snippet(s)
- uncertain: maybe true but not directly supported
- speculative: framed as hypothesis or future guess
If requireCitations=true, only mark supported when evidence is direct.
`,
    user: JSON.stringify(payload),
    jsonSchema: {
      name: "claim_map",
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          receipts: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                claim: { type: "string" },
                label: {
                  type: "string",
                  enum: ["supported", "uncertain", "speculative"]
                },
                sourceIds: { type: "array", items: { type: "string" } },
                snippets: { type: "array", items: { type: "string" } }
              },
              required: ["claim", "label", "sourceIds", "snippets"]
            }
          }
        },
        required: ["receipts"]
      }
    }
  });

  return result.receipts;
}

export async function makeReceiptsReport({ transcript, sources, requireCitations }) {
  const claims = await extractClaims({ transcript });
  const receipts = await mapClaimsToSources({ claims, sources, requireCitations });
  return receipts;
}

