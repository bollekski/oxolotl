// The editor's frame: Orca's frame API as far as the editor uses it, and the texts of Orca's UI
// language. Every module of the editor reaches Orca through here.
import { textsFor } from "./texts/index.ts";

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
