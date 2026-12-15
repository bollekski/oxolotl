import type { Appearance } from "../ui-facade.contract/index.ts";
import { type HostIdentity, type Texts, textsFor } from "./texts/index.ts";

type Subscription = { dispose(): void };

/** One transport per editor. Install it before loading the pages, which capture their language. */
export type Transport = {
  readonly appearance?: {
    readonly value: Appearance;
    save(choice: Appearance): Promise<void>;
  };
  readonly identity: HostIdentity;
  readonly locale: string;
  readonly theme: string;
  request(
    name: string,
    input: unknown,
    options?: { timeoutMs?: number },
  ): Promise<unknown>;
  on(event: string, handler: (payload: unknown) => void): Subscription;
  onWorkspace(handler: (workspace: string) => void): Subscription;
  readMarker?: () => Promise<string>;
  followFontSize(style: Pick<CSSStyleDeclaration, "fontSize">): Promise<void>;
};

export let transport: Transport;
export let texts: Texts;

export function connect(host: Transport): void {
  transport = host;
  texts = textsFor(host.locale, host.identity);
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
