// How the form views (story portable-views/130-native-forms) ask again on their timer: the app's
// fetch reads no event stream (facade.js), so a view asks on `cx.timer` where its HTML view
// waits for a file event, and redraws only when the answer differs from what it shows.

import { sameAnswer } from "../load.js";
import { messageOf } from "../message.js";

/** How often a form view asks the facade again while it is open. */
export const REFRESH_MS = 5000;

/**
 * Asks without showing the loading state first: the data stays in sight until the answer comes.
 * Settles `loading` (load.js) in empty, content or error like `Loading.run`; returns whether the
 * state changed.
 */
export async function refresh(loading, ask, isEmpty) {
  let next;
  try {
    const data = await ask();
    next = { kind: isEmpty(data) ? "empty" : "content", data };
  } catch (error) {
    next = {
      kind: "error",
      detail: messageOf(error),
    };
  }
  if (sameAnswer(next, loading.state)) return false;
  loading.state = next;
  return true;
}
