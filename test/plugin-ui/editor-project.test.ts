// An editor belongs to one project. Orca keeps the editors of other projects mounted while the user
// works elsewhere: src/host/plugin-ui/editor-project.ts against the worker on the fake Orca host.
import { readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  editorTransport,
  type OrcaFrame,
} from "../../src/host/plugin-ui/binding/frame.ts";
import {
  followFocus,
  followWork,
  markerFolder,
  projectOfMarker,
} from "../../src/host/plugin-ui/editor-project.ts";
import activate from "../../src/host/plugin-worker/main.ts";
import {
  type ProjectRequest,
  requests,
  type WorkList,
} from "../../src/host/ui-facade.contract/index.ts";
import { gitProject, removeProject } from "../cli/project.ts";
import { type FakeOrcaHost, fakeOrcaHost } from "../fake-orca-host/index.ts";

const story = "reqs/release-1/010-alpha/010-open.md";
const storyId = "release-1/010-alpha/010-open";

let first: string;
let second: string;
let host: FakeOrcaHost;
beforeEach(async () => {
  first = await gitProject("basic");
  second = await gitProject("basic");
  host = fakeOrcaHost({
    workspaces: [workspace("ws-first", first), workspace("ws-second", second)],
    focused: context("ws-first"),
  });
  activate(host.orca);
});
afterEach(async () => {
  await removeProject(first);
  await removeProject(second);
});

function workspace(id: string, path: string) {
  return { id, path, name: id, branch: "main" };
}

function context(workspaceId: string) {
  return { workspaceId, branch: "main", displayName: workspaceId };
}

/** An editor whose frame is on screen at once. */
const onScreen = () => Promise.resolve();

async function openedProject(editor: OrcaFrame): Promise<ProjectRequest> {
  const transport = editorTransport(editor);
  const folder = await markerFolder(transport, "not in an editor");
  return (await projectOfMarker(transport, folder)).request;
}

async function work(editor: OrcaFrame, project: ProjectRequest) {
  const answer = (await editor.plugin.request(
    requests.workList,
    project,
  )) as WorkList;
  if (answer.kind !== "content") throw new Error(JSON.stringify(answer));
  return answer;
}

async function retitle(project: string, title: string): Promise<void> {
  const path = join(project, story);
  const text = await readFile(path, "utf8");
  await writeFile(path, text.replace(/^# .*$/m, `# ${title}`));
}

describe("an editor opened on an empty marker file", () => {
  it("keeps showing its project after another project got the focus", async () => {
    const editor = host.editorFrame();
    const project = await openedProject(editor);

    host.focus(context("ws-second"));

    expect((await work(editor, project)).project).toBe(basename(first));
  });

  it("follows its own work store while another project has the focus", async () => {
    const editor = host.editorFrame();
    const project = await openedProject(editor);
    let shown = "";
    const refresh = async () => {
      const answer = await work(editor, project);
      const title = answer.items.find((item) => item.id === storyId)?.title;
      shown = `${answer.project}: ${title}`;
    };
    const stop = followWork(
      editorTransport(editor),
      project,
      refresh,
      onScreen,
    );
    host.focus(context("ws-second"));

    await retitle(first, "Renamed in the first project");

    await vi.waitFor(
      () =>
        expect(shown).toBe(`${basename(first)}: Renamed in the first project`),
      { timeout: 3000 },
    );
    stop();
  });
});

describe("an editor opened while Orca still named the workspace left behind", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  /** An editor frame that is on screen only after `show`. */
  function screen() {
    let show = () => {};
    let shown = new Promise<void>((resolve) => {
      show = resolve;
    });
    return {
      seen: () => shown,
      show: () => show(),
      hide() {
        shown = new Promise<void>((resolve) => {
          show = resolve;
        });
      },
    };
  }

  async function openEditor(marker = "") {
    const editor = host.editorFrame(marker);
    const transport = editorTransport(editor);
    const folder = await markerFolder(transport, "not in an editor");
    const opened = await projectOfMarker(transport, folder);
    const frame = screen();
    const moved: ProjectRequest[] = [];
    followFocus(transport, opened, frame.seen, (project) =>
      moved.push(project),
    );
    return { editor, frame, moved };
  }

  /** Longer than the editor waits for a new focus to hold. */
  const settled = () => vi.advanceTimersByTimeAsync(1500);

  it("moves to the project of the workspace it is seen in", async () => {
    const { frame, moved } = await openEditor();
    frame.show();

    host.focus(context("ws-second"));

    await settled();
    expect(moved).toEqual([{ project: second }]);
  });

  it("keeps its project while it is out of sight, also once it is seen again", async () => {
    const { editor, frame, moved } = await openEditor();

    host.focus(context("ws-second"));
    await settled();
    // The user comes back: the frame is on screen before Orca names the workspace again.
    frame.show();
    host.focus(context("ws-first"));
    await settled();

    expect(moved).toEqual([]);
    expect(editor.sent).toEqual([requests.projectFocused]);
  });

  it("keeps its project once it showed it, though its hidden frame still gets animation frames", async () => {
    const { frame, moved } = await openEditor();
    frame.show();
    await settled();

    // The user switches away; the hidden frame counts as seen, as if Orca kept painting it.
    host.focus(context("ws-second"));
    await settled();

    expect(moved).toEqual([]);
  });

  it("keeps its project once it showed it, though Orca names the workspace it returns to late", async () => {
    const { frame, moved } = await openEditor();
    frame.show();
    await settled();
    frame.hide();
    host.focus(context("ws-second"));
    await settled();

    // The user comes back: the frame is on screen before Orca names its workspace again.
    frame.show();
    await settled();
    host.focus(context("ws-first"));
    await settled();

    expect(moved).toEqual([]);
  });

  it("keeps the folder its marker file names", async () => {
    const { frame, moved } = await openEditor(first);
    frame.show();

    host.focus(context("ws-second"));
    await settled();

    expect(moved).toEqual([]);
  });
});
