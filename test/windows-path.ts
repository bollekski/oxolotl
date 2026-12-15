import { posix, win32 } from "node:path/posix";

// Stands in for node:path on Windows while the files lie on this machine:
// `vi.mock("node:path", () => import("../windows-path.ts"))`. A path this module composes or
// splits has `\` as separator, except below an absolute POSIX folder, which the file system here
// has to find.

const onThisMachine = (path: string | undefined) => path?.startsWith("/");
const slashed = (path: string) => path.replaceAll("\\", "/");

export const { basename, delimiter, dirname, extname, isAbsolute, sep } = win32;
export { posix, win32 };

export function join(...parts: string[]): string {
  return onThisMachine(parts[0])
    ? posix.join(...parts.map(slashed))
    : win32.join(...parts);
}

export function resolve(...parts: string[]): string {
  return onThisMachine(parts[0])
    ? posix.resolve(...parts.map(slashed))
    : win32.resolve(...parts);
}

export function relative(from: string, to: string): string {
  return onThisMachine(from)
    ? posix.relative(from, slashed(to)).replaceAll("/", "\\")
    : win32.relative(from, to);
}
