const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export function getApiBase() {
  return API_BASE;
}

export async function createRun(payload) {
  const response = await fetch(`${API_BASE}/api/runs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) {
    const details = data?.details?.join(" | ") || data?.error || "Unknown error";
    throw new Error(details);
  }
  return data;
}

export async function fetchRun(runId) {
  const response = await fetch(`${API_BASE}/api/runs/${runId}`);
  if (!response.ok) {
    throw new Error("Run not found");
  }
  return response.json();
}

