// The peek of the map (harvested from the predecessor's map): a read-only overlay with the newest
// lines of an agent's terminal, read again every two seconds while it is open and in sight. It
// follows the end of the output unless the user scrolled up; "To terminal" brings the tab to the
// front where the host can.
import { requests, type TerminalPeek } from "../../ui-facade.contract/index.ts";
import { showWithNavigation } from "../capabilities.ts";
import { button, el } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { seen } from "../sight.ts";
import { agentLogo } from "./agent-logo.ts";
import { focusTerminal } from "./live.ts";
import { followsEnd, PEEK_EVERY_MS, PEEK_LINES } from "./live-model.ts";

/** The terminal to peek into: its handle, the name the overlay shows and the agent whose logo it carries. */
export type PeekTarget = {
  terminal: string;
  name: string;
  agent: string | null;
};

type PeekHost = {
  /** The element the overlay opens in. */
  frame: HTMLElement;
};

export type Peek = {
  /** Opens the overlay on `target`; `restore` takes the focus back when it closes. */
  open: (target: PeekTarget, restore: () => void) => void;
  /** Closes the overlay; false when none was open. */
  close: () => boolean;
};

/** What the overlay shows: lines still loading, an answer, or a failed "To terminal". */
type Shown = TerminalPeek | { kind: "loading" };

/** The terminal the overlay shows now, its next read and how many reads it asked for. */
type Open = {
  target: PeekTarget;
  restore: () => void;
  timer: number | null;
  asked: number;
};

/** The overlay's nodes and state; `inSight` false while the map is out of sight. */
type Parts = {
  host: PeekHost;
  box: HTMLElement;
  head: HTMLElement;
  body: HTMLElement;
  toTerminal: HTMLElement;
  open: Open | null;
  inSight: boolean;
};

export function createPeek(host: PeekHost): Peek {
  const p = texts.map.peek;
  const parts: Parts = {
    host,
    box: el("section", "k-peek-box"),
    head: el("div", "k-peek-head"),
    body: el("pre", "k-peek-lines"),
    toTerminal: button(
      "k-act k-primary",
      () => void showTerminal(parts),
      p.toTerminal,
    ),
    open: null,
    inSight: true,
  };
  const { box, body } = parts;
  showWithNavigation(parts.toTerminal);
  box.setAttribute("role", "dialog");
  body.tabIndex = 0;
  body.setAttribute("aria-label", p.lines);
  box.append(
    parts.head,
    body,
    el(
      "div",
      "k-node-actions",
      parts.toTerminal,
      button("k-act k-ghost", () => close(parts), p.close),
    ),
  );
  new IntersectionObserver((entries) => {
    parts.inSight = entries.some((entry) => entry.isIntersecting);
    schedule(parts, 0);
  }).observe(host.frame);
  document.addEventListener("visibilitychange", () => schedule(parts, 0));
  box.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    close(parts);
  });
  return {
    open: (target, restore) => openOn(parts, target, restore),
    close: () => close(parts),
  };
}

function openOn(parts: Parts, target: PeekTarget, restore: () => void): void {
  stopReading(parts);
  parts.open = { target, restore, timer: null, asked: 0 };
  const title = texts.map.peek.title(target.name);
  parts.box.setAttribute("aria-label", title);
  parts.head.replaceChildren(
    agentLogo(target.agent, 16),
    el("span", "k-peek-title", title),
  );
  show(parts, { kind: "loading" });
  if (parts.box.parentNode !== parts.host.frame)
    parts.host.frame.append(parts.box);
  parts.body.focus({ preventScroll: true });
  schedule(parts, 0);
}

function close(parts: Parts): boolean {
  const open = parts.open;
  if (open === null) return false;
  stopReading(parts);
  parts.open = null;
  parts.box.remove();
  open.restore();
  return true;
}

function stopReading(parts: Parts): void {
  if (parts.open === null || parts.open.timer === null) return;
  window.clearTimeout(parts.open.timer);
  parts.open.timer = null;
}

/** Reads the lines once more in `delay` ms, while the overlay is open, in sight and the tab visible. */
function schedule(parts: Parts, delay: number): void {
  stopReading(parts);
  const mine = parts.open;
  if (mine === null || !parts.inSight || document.hidden) return;
  mine.timer = window.setTimeout(() => void read(parts, mine), delay);
}

async function read(parts: Parts, mine: Open): Promise<void> {
  const asked = ++mine.asked;
  let answer: TerminalPeek;
  try {
    answer = (await transport.request(requests.terminalPeek, {
      terminal: mine.target.terminal,
      lines: PEEK_LINES,
    })) as TerminalPeek;
  } catch {
    answer = {
      kind: "error",
      cause: texts.map.requestFailed,
    };
  }
  if (parts.open !== mine || asked !== mine.asked) return;
  show(parts, answer);
  // A missing approval does not change by asking again.
  if (answer.kind === "denied") return;
  // A hidden editor shows nobody the lines, so it reads on once it is on screen again.
  void seen().then(() => {
    // Meanwhile the overlay may have closed, or opened on another terminal.
    if (parts.open === mine && asked === mine.asked)
      schedule(parts, PEEK_EVERY_MS);
  });
}

async function showTerminal(parts: Parts): Promise<void> {
  const mine = parts.open;
  if (mine === null) return;
  const failure = await focusTerminal(mine.target.terminal);
  if (parts.open !== mine || failure === null) return;
  stopReading(parts);
  show(parts, { kind: "error", cause: failure });
}

function show(parts: Parts, shown: Shown): void {
  const { body } = parts;
  const follow = followsEnd({
    top: body.scrollTop,
    height: body.scrollHeight,
    client: body.clientHeight,
  });
  body.classList.toggle(
    "k-peek-note",
    shown.kind !== "lines" || shown.lines.length === 0,
  );
  body.classList.toggle(
    "k-peek-fail",
    shown.kind === "error" || shown.kind === "denied",
  );
  body.textContent = textOf(shown);
  if (follow) body.scrollTop = body.scrollHeight;
}

/** The text the overlay shows for `shown`. */
function textOf(shown: Shown): string {
  const p = texts.map.peek;
  switch (shown.kind) {
    case "loading":
      return p.loading;
    case "lines":
      return shown.lines.length === 0 ? p.empty : shown.lines.join("\n");
    case "denied":
      return p.denied;
    case "error":
      return `${p.errorTitle}: ${shown.cause} ${p.errorNext}`;
  }
}
