import { expect, it } from "vitest";
import { renderRunAdvanceLines } from "../../src/host/cli/run.ts";
import { en } from "../../src/host/cli/texts/en.ts";

it("names the merge skill below the done line when advance leaves the branch unmerged", () => {
  expect(
    renderRunAdvanceLines(
      {
        story: "010-ready",
        outcome: "done",
        coach: null,
        mergeSkill: { invocation: "/land", branch: "run/x", base: "main" },
      },
      en,
    ),
  ).toBe(
    "done 010-ready: verified\nleft run/x unmerged; start the merge skill: /land branch run/x base main\n",
  );
});
