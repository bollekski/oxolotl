import { join } from "node:path";

/** The variables that make `home` the user's home folder for a process, on every platform. */
export function homeEnv(home: string) {
  return {
    HOME: home,
    USERPROFILE: home,
    APPDATA: join(home, "AppData", "Roaming"),
    LOCALAPPDATA: join(home, "AppData", "Local"),
  };
}
