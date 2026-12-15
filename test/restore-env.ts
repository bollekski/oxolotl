/**
 * Sets the variables back to `saved`. It keeps the object `process.env`: on Windows a child
 * process started without `env` gets the variables of the original object, not of a new one.
 */
export function restoreEnv(saved: NodeJS.ProcessEnv): void {
  for (const name of Object.keys(process.env))
    if (!(name in saved)) delete process.env[name];
  Object.assign(process.env, saved);
}
