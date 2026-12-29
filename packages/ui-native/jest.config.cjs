// Bun's isolated installs nest packages as node_modules/.bun/<name>@<ver>/node_modules/<name>, which the
// preset's transformIgnorePatterns doesn't know: allow the `.bun/` store entries of the RN packages too.
const RN = "(jest-)?react-native|@react-native(-community)?";
const RN_STORE = "\\.bun/(jest-)?react-native@|\\.bun/@react-native(-community)?\\+";

module.exports = {
  preset: "@react-native/jest-preset",
  testMatch: ["<rootDir>/tests/**/*.test.{ts,tsx}"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  transformIgnorePatterns: [`node_modules/(?!(${RN_STORE})|(${RN})[\\\\/])`],
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/index.ts"],
  coverageThreshold: { global: { statements: 100, branches: 100, functions: 100, lines: 100 } },
};
