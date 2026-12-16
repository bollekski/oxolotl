import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, it, vi } from "vitest";
import { installMod } from "../../src/host/herdr-app/index.ts";
import {
  CoachEntryState,
  evolutionSection,
} from "../../src/host/plugin-ui/native/agents.ts";
import { texts } from "../../src/host/plugin-ui/native/texts.ts";

const ready = {
  kind: "evolution",
  trigger: { kind: "on-demand" },
  autonomy: 2,
  waiting: null,
} as const;

it.each([
  [
    { ...ready, trigger: { kind: "off" } },
    "setup",
    "Evolution is off. Set up with operator.",
  ],
  [
    { ...ready, waiting: "steps/build.md" },
    null,
    "steps/build.md awaits your answer. Reply in the coach’s terminal.",
  ],
  [
    { ...ready, waiting: "proposals/build.md" },
    null,
    "proposals/build.md awaits your answer. Reply in the coach’s terminal.",
  ],
  [
    { kind: "error", cause: "Invalid autonomy." },
    null,
    "Invalid autonomy. Check the project settings and runner, then try again.",
  ],
] as const)(
  "keeps coach.launch unavailable for %j",
  async (answer, action, detail) => {
    const request = vi.fn().mockResolvedValue(answer);
    const coach = new CoachEntryState({ request }, texts.en);
    await coach.refresh();
    expect(coach.entry).toEqual({ action, detail });
    await coach.launch();
    expect(request.mock.calls).toEqual([
      ["project.evolution", { project: null }],
    ]);
  },
);

it("ignores an earlier read that would enable a blocked coach", async () => {
  const old = Promise.withResolvers<unknown>();
  const request = vi
    .fn()
    .mockReturnValueOnce(old.promise)
    .mockRejectedValueOnce(new Error("offline"));
  const coach = new CoachEntryState({ request }, texts.en);
  const first = coach.refresh();
  expect(coach.entry).toEqual({
    action: null,
    detail: "Reading evolution settings …",
  });
  await coach.refresh();
  old.resolve(ready);
  await first;
  expect(coach.entry).toEqual({
    action: null,
    detail: "offline Check the project settings and runner, then try again.",
  });
});

it.each([
  [{ kind: "launched", terminal: "t" }, "Coach gestartet."],
  [
    { kind: "error", cause: "Runner fehlt." },
    "Coach konnte nicht starten. Runner fehlt. Prüfe Projekteinstellungen und Runner und versuche es dann erneut.",
  ],
  [
    {
      kind: "setting",
      fault: {
        fault: "unknown-agent",
        setting: "coachAgent",
        value: "other",
        known: ["claude", "codex"],
      },
    },
    "Coach konnte nicht starten. Die Einstellung coachAgent ist „other“, erwartet eines von claude, codex. Korrigiere sie in settings.json im Ordner oxolotl deiner Benutzerkonfiguration.",
  ],
] as const)(
  "shows one pending launch through its outcome %j",
  async (answer, feedback) => {
    const launch = Promise.withResolvers<unknown>();
    const request = vi
      .fn()
      .mockResolvedValueOnce(ready)
      .mockReturnValue(launch.promise);
    const coach = new CoachEntryState({ request }, texts.de);
    await coach.refresh();
    const first = coach.launch();
    expect(coach.feedback).toBe("Coach wird gestartet …");
    expect(coach.entry.action).toBeNull();
    const second = coach.launch();
    launch.resolve(answer);
    await Promise.all([first, second]);
    expect(request.mock.calls).toEqual([
      ["project.evolution", { project: null }],
      ["coach.launch", { project: null }],
    ]);
    expect(coach.feedback).toBe(feedback);
  },
);

it("shows trigger, autonomy and what the user decides in Evolution", () => {
  expect(
    evolutionSection(
      { ...ready, trigger: { kind: "threshold", items: 4 }, autonomy: 3 },
      texts.de,
    ),
  ).toEqual({
    summary: "Nach 4 Einträgen · Autonomiestufe 3",
    detail:
      "Der Coach kann bessere Einstellungen für Agent, Modell oder Aufwand nach der Messung übernehmen. Über andere Änderungen entscheidest du.",
  });
  expect(evolutionSection(ready, texts.en)).toEqual({
    summary: "On demand · Autonomy level 2",
    detail: "The coach proposes changes. You decide.",
  });
});

// Replace only the drawing surface. The installed menu uses the real cursor, bridge and operator.
it.each([
  [
    "en",
    "Agents",
    "Answers questions about the project and makes changes with you.",
    "Watches a running session and flags problems for you.",
    "Reviews past runs and proposes improvements.",
  ],
  [
    "de",
    "Agenten",
    "Beantwortet Fragen zum Projekt und nimmt mit dir Änderungen vor.",
    "Begleitet eine laufende Session und weist dich auf Probleme hin.",
    "Wertet vergangene Läufe aus und schlägt Verbesserungen vor.",
  ],
] as const)(
  "routes clicks and keys from the installed %s menu",
  async (lang, label, operator, companion, coach) => {
    const appHome = await mkdtemp(join(tmpdir(), "oxo-agents-"));
    try {
      const folder = await installMod({
        appHome,
        launch: { argv: ["oxo", "ui"], env: {} },
      });
      vi.doMock(join(folder, "ui.js"), () => ({
        control: (_theme: unknown, options: object) => options,
        agentPopup: (
          _theme: unknown,
          trigger: object,
          entries: object[] | null,
          pointer: object,
        ) => ({ trigger, entries, pointer }),
      }));
      vi.doMock(join(folder, "views/settings.js"), () => ({
        operatorFeedback: vi.fn(),
      }));
      const { AgentsMenu } = await import(
        pathToFileURL(join(folder, "agents.js")).href
      );
      const request = vi.fn(async (name: string) =>
        name === "project.evolution" ? ready : { kind: "launched" },
      );
      const show = vi.fn();
      const menu = new AgentsMenu(
        { text: texts[lang], facade: { request }, show },
        vi.fn(),
      );
      const tasks: Promise<void>[] = [];
      const cx = {
        notify: vi.fn(),
        spawn: (job: (context: unknown) => Promise<void>) =>
          tasks.push(job(cx)),
      };
      const key = (key: string) => menu.key({ key, keystroke: key }, cx);
      const { trigger } = menu.render({});
      expect(trigger.label).toBe(label);
      trigger.run(cx);
      await Promise.all(tasks);
      const { entries } = menu.render({});
      expect(entries).toMatchObject([
        { label: "Operator", description: operator },
        { label: "Companion", description: companion },
        { label: "Coach", description: coach },
      ]);
      entries[0].run(cx);
      await Promise.all(tasks);
      expect(request).toHaveBeenCalledWith(
        "operator.launch",
        { project: null, target: "operator" },
        cx,
      );
      key("alt-a");
      menu.render({});
      key("down");
      key("enter");
      expect(show).toHaveBeenCalledWith("companion", cx);
      key("alt-a");
      await Promise.all(tasks);
      menu.render({});
      key("up");
      key("enter");
      expect(request).toHaveBeenLastCalledWith("coach.launch", {
        project: null,
      });
      await Promise.all(tasks);

      key("alt-a");
      const { pointer } = menu.render({});
      pointer.hoverTrigger(true);
      pointer.pressOutside();
      menu.render({}).trigger.run(cx);
      expect(menu.render({}).entries).toBeNull();
      key("alt-a");
      pointer.hoverTrigger(false);
      pointer.pressOutside();
      expect(menu.render({}).entries).toBeNull();
    } finally {
      await rm(appHome, { recursive: true, force: true });
    }
  },
);
