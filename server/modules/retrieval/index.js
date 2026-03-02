import { DEFAULT_CHUNK_SIZE, ENABLE_WEB_SEARCH, MAX_NOTES_CHARS } from "../common/config.js";
import { chunkText, extractUrlTitle, stripHtmlToReadableText, truncateText } from "../common/text.js";

function normalizeUrlList(urlText = "") {
  return urlText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function loadNotes(notesText = "") {
  const clean = notesText.trim();
  if (!clean) return [];
  if (clean.length > MAX_NOTES_CHARS) {
    throw new Error(`Notes exceed max size (${MAX_NOTES_CHARS} chars). Reduce input size.`);
  }
  const chunks = chunkText(clean, DEFAULT_CHUNK_SIZE);
  return chunks.map((text, index) => ({
    id: `notes-${index + 1}`,
    title: index === 0 ? "Notes" : `Notes Part ${index + 1}`,
    type: "notes",
    url: null,
    text
  }));
}

export async function fetchUrls(urlText = "", maxSources = 5) {
  const urls = normalizeUrlList(urlText).slice(0, maxSources);
  const sources = [];
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        continue;
      }
      const html = await response.text();
      const readable = stripHtmlToReadableText(html);
      if (!readable || readable.length < 300) {
        continue;
      }
      sources.push({
        id: `url-${sources.length + 1}`,
        title: extractUrlTitle(url),
        type: "url",
        url,
        text: truncateText(readable, 20000)
      });
    } catch {
      // Skip bad URLs; surfaced indirectly by missing source in output.
    }
  }
  return sources;
}

export async function searchWeb(topic, maxSources = 3) {
  if (!ENABLE_WEB_SEARCH || !topic.trim()) return [];
  // Feature-flag placeholder for future provider integration.
  return [
    {
      id: "web-1",
      title: "Web search is enabled but not configured",
      type: "web",
      url: null,
      text: `Topic: ${topic}. Configure a search provider integration to pull web sources. Max requested: ${maxSources}.`
    }
  ];
}

export async function buildSourcePack(inputs, options) {
  const notesSources = loadNotes(inputs.notesText);
  const urlSources = await fetchUrls(inputs.urlsText, options.maxSources);
  const webSources =
    options.retrievalMode === "provided_plus_web" ? await searchWeb(inputs.topic, options.maxSources) : [];
  return [...notesSources, ...urlSources, ...webSources];
}

