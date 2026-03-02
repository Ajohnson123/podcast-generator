import { useMemo, useState } from "react";
import { createRun, fetchRun, getApiBase } from "./lib/api";

const defaultForm = {
  topic: "",
  durationMin: 15,
  format: "solo",
  tone: "curious",
  audienceLevel: "smart 5th grader",
  notesText: "",
  urlsText: "",
  retrievalMode: "provided_only",
  maxSources: 5,
  requireCitations: true,
  voiceStyle: "energetic",
  voicePace: 1,
  voiceExpressiveness: 0.7
};

const tabs = ["Beat Sheet", "Transcript", "Receipts", "Audio"];

function formatPayload(form) {
  return {
    topic: form.topic,
    notesText: form.notesText,
    urlsText: form.urlsText,
    options: {
      topic: form.topic,
      durationMin: Number(form.durationMin),
      format: form.format,
      tone: form.tone,
      audienceLevel: form.audienceLevel,
      requireCitations: form.requireCitations,
      maxSources: Number(form.maxSources),
      retrievalMode: form.retrievalMode,
      voiceStyle: form.voiceStyle,
      voicePace: Number(form.voicePace),
      voiceExpressiveness: Number(form.voiceExpressiveness)
    }
  };
}

export default function App() {
  const [form, setForm] = useState(defaultForm);
  const [activeTab, setActiveTab] = useState("Beat Sheet");
  const [run, setRun] = useState(null);
  const [progress, setProgress] = useState([]);
  const [error, setError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const coverage = useMemo(() => {
    if (!run?.receipts?.length) return { supported: 0, total: 0 };
    const supported = run.receipts.filter((item) => item.label === "supported").length;
    return { supported, total: run.receipts.length };
  }, [run]);

  async function handleFileUpload(event) {
    const files = Array.from(event.target.files || []);
    const contents = await Promise.all(files.map((file) => file.text()));
    setForm((prev) => ({
      ...prev,
      notesText: [prev.notesText, ...contents].filter(Boolean).join("\n\n")
    }));
  }

  async function handleGenerate() {
    setError("");
    setRun(null);
    setProgress([]);
    setIsGenerating(true);
    try {
      const payload = formatPayload(form);
      const { runId } = await createRun(payload);
      const eventSource = new EventSource(`${getApiBase()}/api/runs/${runId}/stream`);
      eventSource.addEventListener("progress", (event) => {
        const data = JSON.parse(event.data);
        setProgress((prev) => [...prev, data]);
      });
      eventSource.addEventListener("failed", (event) => {
        const data = JSON.parse(event.data);
        setError(data.message || "Run failed.");
        setIsGenerating(false);
        eventSource.close();
      });
      eventSource.addEventListener("completed", async () => {
        const finishedRun = await fetchRun(runId);
        setRun(finishedRun);
        setIsGenerating(false);
        eventSource.close();
      });
    } catch (runError) {
      setIsGenerating(false);
      setError(runError.message);
    }
  }

  return (
    <div className="app">
      <header>
        <h1>Local Podcast Generator</h1>
        <p>Truth before voice: grounded script, receipts, then audio.</p>
      </header>

      <main className="layout">
        <section className="card inputs">
          <h2>Inputs</h2>

          <label>
            Topic
            <input
              value={form.topic}
              onChange={(event) => setForm((prev) => ({ ...prev, topic: event.target.value }))}
              placeholder="What should this episode explain?"
            />
          </label>

          <label>
            Desired Duration
            <select
              value={form.durationMin}
              onChange={(event) => setForm((prev) => ({ ...prev, durationMin: Number(event.target.value) }))}
            >
              {[5, 10, 15, 20, 30, 45].map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} min
                </option>
              ))}
            </select>
          </label>

          <fieldset>
            <legend>Format</legend>
            <label>
              <input
                type="radio"
                checked={form.format === "solo"}
                onChange={() => setForm((prev) => ({ ...prev, format: "solo" }))}
              />
              Solo
            </label>
            <label className="disabled-option">
              <input type="radio" disabled />
              Two hosts (coming soon)
            </label>
            <label className="disabled-option">
              <input type="radio" disabled />
              Interview sim (coming soon)
            </label>
          </fieldset>

          <label>
            Tone
            <input value={form.tone} onChange={(event) => setForm((prev) => ({ ...prev, tone: event.target.value }))} />
          </label>

          <label>
            Audience Level
            <input
              value={form.audienceLevel}
              onChange={(event) => setForm((prev) => ({ ...prev, audienceLevel: event.target.value }))}
            />
          </label>

          <label>
            Notes
            <textarea
              rows={7}
              value={form.notesText}
              onChange={(event) => setForm((prev) => ({ ...prev, notesText: event.target.value }))}
              placeholder="Paste your notes..."
            />
          </label>

          <label>
            Upload .txt/.md
            <input type="file" accept=".txt,.md" multiple onChange={handleFileUpload} />
          </label>

          <label>
            URLs (one per line)
            <textarea
              rows={5}
              value={form.urlsText}
              onChange={(event) => setForm((prev) => ({ ...prev, urlsText: event.target.value }))}
            />
          </label>

          <label>
            Retrieval Mode
            <select
              value={form.retrievalMode}
              onChange={(event) => setForm((prev) => ({ ...prev, retrievalMode: event.target.value }))}
            >
              <option value="provided_only">Provided only</option>
              <option value="provided_plus_web">Provided + web</option>
            </select>
          </label>

          <label>
            Max sources
            <input
              type="number"
              min={1}
              max={10}
              value={form.maxSources}
              onChange={(event) => setForm((prev) => ({ ...prev, maxSources: Number(event.target.value) }))}
            />
          </label>

          <label className="toggle">
            <input
              type="checkbox"
              checked={form.requireCitations}
              onChange={(event) => setForm((prev) => ({ ...prev, requireCitations: event.target.checked }))}
            />
            Require citations for claims
          </label>

          <details>
            <summary>Audio personality</summary>
            <label>
              Voice style
              <select
                value={form.voiceStyle}
                onChange={(event) => setForm((prev) => ({ ...prev, voiceStyle: event.target.value }))}
              >
                <option value="energetic">Energetic</option>
                <option value="warm">Warm</option>
                <option value="analytical">Analytical</option>
                <option value="neutral">Neutral</option>
              </select>
            </label>
            <label>
              Voice pace ({form.voicePace})
              <input
                type="range"
                min={0.8}
                max={1.2}
                step={0.05}
                value={form.voicePace}
                onChange={(event) => setForm((prev) => ({ ...prev, voicePace: Number(event.target.value) }))}
              />
            </label>
            <label>
              Expressiveness ({form.voiceExpressiveness})
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={form.voiceExpressiveness}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, voiceExpressiveness: Number(event.target.value) }))
                }
              />
            </label>
          </details>
        </section>

        <section className="card outputs">
          <div className="tab-list">
            {tabs.map((tab) => (
              <button
                key={tab}
                className={activeTab === tab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
                type="button"
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "Beat Sheet" && (
            <pre>{run?.beatSheet ? JSON.stringify(run.beatSheet, null, 2) : "No beat sheet yet."}</pre>
          )}
          {activeTab === "Transcript" && <pre>{run?.transcript?.fullText || "No transcript yet."}</pre>}
          {activeTab === "Receipts" && (
            <div>
              <p>
                Supported claims: {coverage.supported}/{coverage.total}
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Claim</th>
                    <th>Label</th>
                    <th>Sources</th>
                    <th>Snippets</th>
                  </tr>
                </thead>
                <tbody>
                  {(run?.receipts || []).map((item, index) => (
                    <tr key={`${item.claim}-${index}`}>
                      <td>{item.claim}</td>
                      <td>{item.label}</td>
                      <td>{item.sourceIds.join(", ")}</td>
                      <td>{item.snippets.join(" | ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {activeTab === "Audio" && (
            <div>
              {run?.audio?.url ? (
                <>
                  <audio controls src={`${getApiBase()}${run.audio.url}`} />
                  <a href={`${getApiBase()}${run.audio.url}`} download>
                    Download audio
                  </a>
                </>
              ) : (
                <p>No audio yet.</p>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="card generate-panel">
        <button type="button" onClick={handleGenerate} disabled={isGenerating}>
          {isGenerating ? "Generating..." : "Generate"}
        </button>
        {error && <p className="error">{error}</p>}
        <ul>
          {progress.map((item, index) => (
            <li key={`${item.step}-${index}`}>
              [{item.step}] {item.message}
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}

