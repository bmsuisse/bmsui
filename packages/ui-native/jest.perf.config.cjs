const base = require("./jest.config.cjs");

// Perf budgets: exact render counts, generous wall-clock limits (CI noise), one worker via --runInBand.
module.exports = {
  ...base,
  testMatch: ["<rootDir>/tests/perf/**/*.perf.{ts,tsx}"],
  setupFilesAfterEnv: [],
  collectCoverageFrom: undefined,
  coverageThreshold: undefined,
};
