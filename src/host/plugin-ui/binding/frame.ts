import { messageOf, type Transport } from "../frame.ts";
import { orca } from "./identity.ts";
import { theme } from "./theme.ts";

type EditorTypography = { readonly fontSize: number };

/** The part of Orca's frame API this editor uses (`orca plugin types`, orca/frame). */
export type OrcaFrame = {
  readonly locale: string;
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

export function editorTransport(frame: OrcaFrame): Transport {
  const marker = frame.document;
  return {
    identity: orca,
    locale: frame.locale,
    theme,
    request: (...args) => frame.plugin.request(...args),
    on: (event, handler) => frame.plugin.on(event, handler),
    onWorkspace: (handler) =>
      frame.on("workspace.changed", ({ context }) => {
        if (context?.workspaceId !== undefined) handler(context.workspaceId);
      }),
    readMarker:
      marker &&
      (async () => {
        const { content } = await marker.get();
        return content.kind === "text" ? content.text : "";
      }),
    followFontSize: (style) => followEditorFontSize(frame, style),
  };
}

/** The frame keeps one subscription for its lifetime, across all project pages. */
async function followEditorFontSize(
  frame: OrcaFrame,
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
