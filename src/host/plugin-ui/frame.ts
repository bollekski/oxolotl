// The editor's frame: Orca's frame API as far as the editor uses it, and the texts of Orca's UI
// language. Every module of the editor reaches Orca through here.
import { textsFor } from "./texts/index.ts";

type EditorTypography = { readonly fontSize: number };

/** The part of Orca's frame API this editor uses (`orca plugin types`, orca/frame). */
export type OrcaFrame = {
  readonly locale: string;
  /** Hears an event of Orca; `agent.status.changed` needs the approval to read agents. */
  on(event: "agent.status.changed", handler: () => void): { dispose(): void };
  /** The focused workspace or its terminals changed; a new subscriber hears the current one first. */
  on(
    event: "workspace.changed",
    handler: (payload: { context: { workspaceId?: string } | null }) => void,
  ): { dispose(): void };
  on(
    event: "editor.typography.changed",
    handler: (payload: EditorTypography) => void,
  ): { dispose(): void };
  readonly host?: {
    has(method: string): boolean;
    call(
      method: "editor.readTypography",
    ): Promise<EditorTypography | null | undefined>;
  };
  readonly plugin: {
    /** Orca gives a request 30 s unless `timeoutMs` says otherwise. */
    request(
      name: string,
      input: unknown,
      options?: { timeoutMs?: number },
    ): Promise<unknown>;
    /** Hears what the worker posts under `event`. */
    on(event: string, handler: (payload: unknown) => void): { dispose(): void };
  };
  readonly document?: {
    get(): Promise<{
      content: { kind: "text"; text: string } | { kind: "bytes" };
    }>;
  };
};

declare const orca: OrcaFrame;

export const frame: OrcaFrame = orca;

export const texts = textsFor(orca.locale);

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The frame keeps one subscription for its lifetime, across all project pages. */
export async function followEditorFontSize(
  rootStyle: Pick<CSSStyleDeclaration, "fontSize">,
): Promise<void> {
  const defaultSize = "13px";
  const method = "editor.readTypography";
  const event = "editor.typography.changed";
  const useDefault = (reason: string): void => {
    rootStyle.fontSize = defaultSize;
    console.warn(`Editor font size: ${reason}. Using 13 px.`);
  };
  const apply = (
    source: string,
    typography: EditorTypography | null | undefined,
  ): void => {
    const size = typography?.fontSize;
    if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) {
      useDefault(`${source} returned no usable font size`);
      return;
    }
    rootStyle.fontSize = `${size}px`;
  };

  rootStyle.fontSize = defaultSize;
  const host = frame.host;
  if (!host?.has(method)) {
    useDefault(`${method} is unavailable in this Orca editor`);
    return;
  }
  // Subscribe first so a settings change during the read cannot be lost.
  let changed = false;
  frame.on(event, (typography) => {
    changed = true;
    apply(event, typography);
  });
  let initial: EditorTypography | null | undefined;
  try {
    initial = await host.call(method);
  } catch (error) {
    if (!changed) useDefault(`${method} failed: ${messageOf(error)}`);
    return;
  }
  if (!changed) apply(method, initial);
}
