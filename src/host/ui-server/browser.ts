import { readFile } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import { BlockList, isIP } from "node:net";
import { name } from "../../cross-cutting/product.model/index.ts";

const privateNetworks = new BlockList();
privateNetworks.addSubnet("10.0.0.0", 8);
privateNetworks.addSubnet("172.16.0.0", 12);
privateNetworks.addSubnet("192.168.0.0", 16);
privateNetworks.addSubnet("100.64.0.0", 10);
privateNetworks.addSubnet("fc00::", 7, "ipv6");

export function listenAddress(address: string): string {
  const family = isIP(address);
  if (
    address === "127.0.0.1" ||
    address === "::1" ||
    (family && privateNetworks.check(address, family === 6 ? "ipv6" : "ipv4"))
  )
    return address;
  throw new Error(
    `Invalid oxo ui --bind address "${address}". Name one private network IP or omit --bind for loopback.`,
  );
}

// Only public assets. The fragment never reaches this handler and the page contains no project data.
export async function serveBrowser(
  path: string,
  response: ServerResponse,
): Promise<void> {
  response.setHeader("cache-control", "no-store");
  response.setHeader("x-content-type-options", "nosniff");
  response.setHeader(
    "content-security-policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
  );
  if (path === "/") {
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(
      `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name}</title><script type="module" src="/browser.js"></script><body></body>`,
    );
    return;
  }
  response.setHeader("content-type", "text/javascript; charset=utf-8");
  response.end(
    await readFile(new URL("../../../build/browser.js", import.meta.url)),
  );
}
