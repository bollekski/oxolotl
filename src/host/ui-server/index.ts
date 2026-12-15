// The UI facade over HTTP on one local address, for a host whose views cannot run the facade themselves
// (docs/components.md, "ui-server"; feature portable-views, "Decisions"). Every data request carries
// the server's token, because the server can start agents and any local page could reach it.
//
//   POST /requests/<name>   body: the request's input as JSON; answer: the facade's answer as JSON
//   GET  /events            text/event-stream: each event the facade posts, as `event:` and `data:`
import { timingSafeEqual } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";
import { appearanceOf, type UiFacade } from "../ui-facade.contract/index.ts";
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";
import { listenAddress, serveBrowser } from "./browser.ts";

/** Default unless the user names one private address. */
const LOOPBACK = "127.0.0.1";

/** The largest request body the server reads; a view's input is far smaller. */
const MAX_BODY_BYTES = 1024 * 1024;

/** How often an open event stream gets a comment, so idle proxies and clients keep it. */
const KEEP_ALIVE_MS = 15_000;

const REQUESTS_PATH = "/requests/";
const EVENTS_PATH = "/events";

/** Carries the facade's events to every client that keeps the event stream open. */
export type EventChannel = {
  /** Sends the event to every open stream; fire and forget. */
  post(event: string, payload: JsonValue): void;
  /** Keeps `response` open as an event stream until the client leaves. */
  open(response: ServerResponse): void;
};

export function createEventChannel(): EventChannel {
  const streams = new Set<ServerResponse>();
  return {
    post(event, payload) {
      const message = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
      for (const stream of streams) stream.write(message);
    },
    open(response) {
      response.writeHead(200, {
        "content-type": "text/event-stream",
        "cache-control": "no-store",
        connection: "keep-alive",
      });
      // The first line tells the client the stream is open before any event comes.
      response.write(": open\n\n");
      const keepAlive = setInterval(
        () => response.write(": keep-alive\n\n"),
        KEEP_ALIVE_MS,
      ).unref();
      streams.add(response);
      response.on("close", () => {
        clearInterval(keepAlive);
        streams.delete(response);
      });
    },
  };
}

export type ServedUi = {
  /** Where the server listens, such as `http://127.0.0.1:41234`. */
  address: string;
  /** Ends every open stream and stops listening. */
  close(): Promise<void>;
};

type ServeOptions = {
  facade: UiFacade;
  bind?: string | undefined;
  uiState: UiState;
  events: EventChannel;
  projectDir: string;
  /** The secret every request carries as `Authorization: Bearer <token>`. */
  token: string;
  /** The port to listen on; 0 lets the system pick a free one. */
  port: number;
};

/** Listens on one address and answers the facade's requests and events for clients with the token. */
export async function serveUi({
  port,
  bind = LOOPBACK,
  ...options
}: ServeOptions): Promise<ServedUi> {
  const host = listenAddress(bind);
  const server = createServer((request, response) => {
    void route(request, response, options).catch((error: unknown) => {
      if (!response.headersSent)
        send(response, 500, { error: messageOf(error) });
      else response.end();
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.off("error", reject);
      resolve();
    });
  });
  const { port: bound } = server.address() as AddressInfo;
  return {
    address: `http://${host.includes(":") ? `[${host}]` : host}:${bound}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

async function route(
  request: IncomingMessage,
  response: ServerResponse,
  { facade, events, projectDir, token, uiState }: Omit<ServeOptions, "port">,
): Promise<void> {
  const path = new URL(request.url ?? "/", `http://${LOOPBACK}`).pathname;
  if (request.method === "GET" && (path === "/" || path === "/browser.js"))
    return serveBrowser(path, response);
  if (!carriesToken(request, token)) {
    send(response, 401, {
      error:
        'This request carries no valid token. Send the token `oxo ui` printed as "Authorization: Bearer <token>".',
    });
    return;
  }

  if (path === "/appearance") {
    const entry = "browserAppearance";
    if (request.method === "GET") {
      const saved = await uiState.get(projectDir, entry);
      send(response, 200, {
        project: projectDir,
        appearance:
          saved === null
            ? { theme: "system", language: "browser" }
            : appearanceOf(saved),
      });
      return;
    }
    if (request.method !== "PUT") return refuseMethod(response, "GET, PUT");
    const body = await readBody(request);
    if (body.kind === "too-large")
      return send(response, 413, {
        error: "Send only theme and language to /appearance.",
      });
    let appearance: ReturnType<typeof appearanceOf>;
    try {
      appearance = appearanceOf(JSON.parse(body.text));
    } catch (error) {
      return send(response, 400, { error: messageOf(error) });
    }
    await uiState.set(projectDir, entry, appearance);
    return send(response, 200, appearance);
  }
  if (path === EVENTS_PATH) {
    if (request.method !== "GET") return refuseMethod(response, "GET");
    events.open(response);
    return;
  }
  if (path.startsWith(REQUESTS_PATH)) {
    if (request.method !== "POST") return refuseMethod(response, "POST");
    await answer(
      facade,
      projectDir,
      decodeURIComponent(path.slice(REQUESTS_PATH.length)),
      request,
      response,
    );
    return;
  }
  send(response, 404, {
    error: `No resource at ${path}. Send POST ${REQUESTS_PATH}<request> or GET ${EVENTS_PATH}.`,
  });
}

async function answer(
  facade: UiFacade,
  projectDir: string,
  name: string,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  if (!facade.requests.includes(name)) {
    send(response, 404, {
      error: `The UI facade answers no request ${name}. Send one of ${facade.requests.join(", ")}.`,
    });
    return;
  }
  const body = await readBody(request);
  if (body.kind === "too-large") {
    response.setHeader("connection", "close");
    send(response, 413, {
      error: `The request body is larger than ${MAX_BODY_BYTES} bytes. Send the request's input only.`,
    });
    return;
  }
  let input: unknown;
  try {
    input = body.text === "" ? undefined : JSON.parse(body.text);
  } catch (error) {
    send(response, 400, {
      error: `The request body is no JSON: ${messageOf(error)}. Send the request's input as JSON.`,
    });
    return;
  }
  if (
    typeof input === "object" &&
    input !== null &&
    "project" in input &&
    typeof input.project === "string"
  ) {
    // On Windows git writes `/` in a path where a client may write a backslash.
    if (resolve(input.project) !== resolve(projectDir)) {
      send(response, 400, {
        error: `This server serves ${projectDir}. Send that folder or null as the project.`,
      });
      return;
    }
    // The facade keeps its state by this path, so it gets one spelling.
    input = { ...input, project: projectDir };
  }
  let answered: unknown;
  try {
    answered = await facade.answer(name, input);
  } catch (error) {
    // The facade rejects malformed input and failures it cannot answer, as in a host's worker.
    send(response, 500, { error: messageOf(error) });
    return;
  }
  send(response, 200, answered ?? null);
}

function carriesToken(request: IncomingMessage, token: string): boolean {
  const header = request.headers.authorization;
  const prefix = "Bearer ";
  if (header === undefined || !header.startsWith(prefix)) return false;
  const given = Buffer.from(header.slice(prefix.length));
  const expected = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function readBody(
  request: IncomingMessage,
): Promise<{ kind: "text"; text: string } | { kind: "too-large" }> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) return { kind: "too-large" };
    chunks.push(chunk as Buffer);
  }
  return { kind: "text", text: Buffer.concat(chunks).toString("utf8") };
}

function refuseMethod(response: ServerResponse, allowed: string): void {
  response.setHeader("allow", allowed);
  send(response, 405, { error: `This resource takes ${allowed} only.` });
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
