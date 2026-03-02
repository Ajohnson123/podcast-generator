const subscribersByRunId = new Map();

export function subscribeToRun(runId, res) {
  const list = subscribersByRunId.get(runId) || [];
  list.push(res);
  subscribersByRunId.set(runId, list);

  return () => {
    const current = subscribersByRunId.get(runId) || [];
    subscribersByRunId.set(
      runId,
      current.filter((entry) => entry !== res)
    );
  };
}

export function emitRunEvent(runId, eventName, payload) {
  const list = subscribersByRunId.get(runId) || [];
  const serialized = JSON.stringify(payload);
  for (const res of list) {
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${serialized}\n\n`);
  }
}

