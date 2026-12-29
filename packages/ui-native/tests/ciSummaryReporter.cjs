// Emits one GitHub annotation when a run fails, so the reason is visible without the raw job log.
module.exports = class CiSummaryReporter {
  onRunComplete(_contexts, r) {
    if (!r.numFailedTests && !r.numFailedTestSuites && !r.numRuntimeErrorTestSuites) return;
    const failed = r.testResults
      .filter((t) => t.numFailingTests || t.testExecError)
      .map((t) => `${t.testFilePath.replace(process.cwd(), "")}: ${t.testExecError?.message ?? t.failureMessage ?? ""}`.slice(0, 300))
      .slice(0, 5);
    const msg = `jest failed: suites ${r.numFailedTestSuites}, tests ${r.numFailedTests}, runtimeError=${r.runExecError?.message ?? "none"}, ${failed.join(" | ")}`;
    process.stdout.write(`::error title=ui-native jest::${msg.replace(/\r?\n/g, " %0A ")}\n`);
  }
};
