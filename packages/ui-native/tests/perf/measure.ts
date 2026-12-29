/** Median wall-clock milliseconds of `fn` over `runs` runs (after one warm-up). */
export function medianMs(fn: () => void, runs = 7): number {
  fn();
  const samples: number[] = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    fn();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return samples[Math.floor(samples.length / 2)]!;
}

/** Async variant for render timings. */
export async function medianMsAsync(fn: () => Promise<void>, runs = 5): Promise<number> {
  await fn();
  const samples: number[] = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    await fn();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return samples[Math.floor(samples.length / 2)]!;
}

/** Prints a timing line (the RN jest preset silences console). */
export function report(name: string, ms: number): void {
  process.stdout.write(`perf  ${name}: ${ms.toFixed(1)} ms\n`);
}
