import assert from "node:assert/strict";
import { validateRunInput } from "../modules/common/validation.js";
import { chunkText } from "../modules/common/text.js";
import { loadNotes } from "../modules/retrieval/index.js";
import { buildVoiceInstructions, estimateTargetWordCount } from "../modules/audio/index.js";

const tests = [
  function validateAcceptsValidPayload() {
    const errors = validateRunInput({
      topic: "test",
      notesText: "",
      urlsText: "",
      options: {
        durationMin: 10,
        format: "solo",
        retrievalMode: "provided_only",
        maxSources: 5
      }
    });
    assert.equal(errors.length, 0);
  },
  function validateRequiresInput() {
    const errors = validateRunInput({
      topic: " ",
      notesText: "",
      urlsText: "",
      options: {
        durationMin: 10,
        format: "solo",
        retrievalMode: "provided_only",
        maxSources: 5
      }
    });
    assert.ok(errors.length > 0);
  },
  function chunkingWorks() {
    assert.deepEqual(chunkText("abcdefghij", 4), ["abcd", "efgh", "ij"]);
  },
  function loadNotesCreatesSource() {
    const sources = loadNotes("hello world");
    assert.equal(sources.length, 1);
    assert.equal(sources[0].type, "notes");
  },
  function wordEstimateWorks() {
    assert.equal(estimateTargetWordCount(10), 1450);
  },
  function voiceInstructionsIncludeControls() {
    const instructions = buildVoiceInstructions({
      voiceStyle: "energetic",
      voicePace: 1.1,
      voiceExpressiveness: 0.8
    });
    assert.ok(instructions.includes("energetic"));
    assert.ok(instructions.includes("1.1"));
    assert.ok(instructions.includes("0.8"));
  }
];

let failed = 0;
for (const runTest of tests) {
  try {
    runTest();
    // eslint-disable-next-line no-console
    console.log(`PASS ${runTest.name}`);
  } catch (error) {
    failed += 1;
    // eslint-disable-next-line no-console
    console.error(`FAIL ${runTest.name}: ${error.message}`);
  }
}

if (failed > 0) {
  process.exit(1);
}

