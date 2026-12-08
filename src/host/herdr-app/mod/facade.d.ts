// Types of facade.js for the tests; the app loads the JavaScript only.

export class FacadeFault extends Error {
  constructor(request: string, detail: string);
  readonly request: string;
  readonly detail: string;
}

export type Facade = {
  request(name: string, input: unknown): Promise<unknown>;
};

export function facadeClient(
  server: { address: string; token: string },
  fetch: (
    url: string,
    init: { method: string; headers: Record<string, string>; body: string },
  ) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>,
): Facade;
