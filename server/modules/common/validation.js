export function validateRunInput(input) {
  const errors = [];
  const options = input.options || {};
  const hasTopic = Boolean((input.topic || "").trim());
  const hasNotes = Boolean((input.notesText || "").trim());
  const hasUrls = Boolean((input.urlsText || "").trim());

  if (!hasTopic && !hasNotes && !hasUrls) {
    errors.push("Provide at least one source input: topic, notes, or URLs.");
  }
  if (![5, 10, 15, 20, 30, 45].includes(options.durationMin)) {
    errors.push("Duration must be one of 5, 10, 15, 20, 30, 45.");
  }
  if (!["solo", "two_hosts", "interview"].includes(options.format)) {
    errors.push("Format is invalid.");
  }
  if (!["provided_only", "provided_plus_web"].includes(options.retrievalMode)) {
    errors.push("Retrieval mode is invalid.");
  }
  if (typeof options.maxSources !== "number" || options.maxSources < 1 || options.maxSources > 10) {
    errors.push("Max sources must be between 1 and 10.");
  }

  return errors;
}

