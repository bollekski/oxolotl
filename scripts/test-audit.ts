// Lists the tests a mutation run shows to be redundant: every mutant such a test kills is also
// killed by a test that stays. Reads the JSON report of `npx stryker run` (stryker.config.json).
//
//   node scripts/test-audit.ts [report]   exit 0: no redundant test, 1: redundant tests listed,
//                                         2: report missing or not made with disableBail
import { readFileSync } from "node:fs";

type Mutant = { id: string; status: string; killedBy?: string[]; coveredBy?: string[] };
type Report = {
  files: Record<string, { mutants: Mutant[] }>;
  testFiles?: Record<string, { tests: { id: string; name: string }[] }>;
};

export type Audit = {
  /** Tests whose kills the remaining tests cover, with a test that takes over one of their kills. */
  redundant: { test: string; keptBy: string | null }[];
  /** Tests that cover no mutated code: CLI tests that run the built binary, or code outside `mutate`. */
  unmeasured: string[];
};

/** Drops tests, fewest kills first, while every killed mutant keeps a killer. */
export function audit(report: Report): Audit {
  const names = new Map<string, string>();
  for (const [file, { tests }] of Object.entries(report.testFiles ?? {}))
    for (const t of tests) names.set(t.id, `${file} > ${t.name}`);
  if (names.size === 0) throw new Error("report lists no tests: run stryker with the json reporter");

  const kills = new Map<string, Set<string>>([...names.keys()].map((id) => [id, new Set()]));
  const killers = new Map<string, Set<string>>();
  const covering = new Set<string>();
  for (const { mutants } of Object.values(report.files))
    for (const m of mutants) {
      for (const t of m.coveredBy ?? []) covering.add(t);
      if (m.status !== "Killed") continue;
      const by = m.killedBy ?? [];
      if (by.length === 0) throw new Error(`mutant ${m.id} is killed without killedBy: rerun stryker with perTest coverage`);
      killers.set(m.id, new Set(by));
      for (const t of by) kills.get(t)?.add(m.id);
    }

  const remaining = new Set(names.keys());
  const redundant: Audit["redundant"] = [];
  const byKills = [...covering].filter((t) => names.has(t))
    .sort((a, b) => (kills.get(a)?.size ?? 0) - (kills.get(b)?.size ?? 0) || a.localeCompare(b));
  for (const test of byKills) {
    const own = [...(kills.get(test) ?? [])];
    const keeper = (m: string) => [...(killers.get(m) ?? [])].find((t) => t !== test && remaining.has(t));
    if (own.every((m) => keeper(m) !== undefined)) {
      remaining.delete(test);
      const first = own[0];
      const by = first === undefined ? undefined : keeper(first);
      redundant.push({ test: names.get(test) ?? test, keptBy: by === undefined ? null : (names.get(by) ?? by) });
    }
  }
  const unmeasured = [...names.keys()].filter((t) => !covering.has(t)).map((t) => names.get(t) ?? t);
  return { redundant, unmeasured };
}

if (import.meta.main) {
  const path = process.argv[2] ?? "reports/mutation/mutation.json";
  let report: Report;
  try {
    report = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    console.error(`test-audit: cannot read ${path} (${(e as Error).message}); run npx stryker run first`);
    process.exit(2);
  }
  let result: Audit;
  try {
    result = audit(report);
  } catch (e) {
    console.error(`test-audit: ${(e as Error).message}`);
    process.exit(2);
  }
  for (const r of result.redundant)
    console.log(`redundant  ${r.test}${r.keptBy ? `  (kills also: ${r.keptBy})` : "  (kills nothing)"}`);
  console.log(`\n${result.redundant.length} redundant, ${result.unmeasured.length} unmeasured (cover no mutated code)`);
  process.exit(result.redundant.length > 0 ? 1 : 0);
}
