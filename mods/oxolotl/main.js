// The files oxolotl's herdr app gallery entry carries (RECIPE.md at the repository root). The
// pane itself comes with the command line: `oxo init` replaces this folder with it
// (src/host/herdr-app/). Copied by hand, this note names that step.

import { v_flex } from "gpui-base";
import { div, View } from "gpui-kit";
import { checking, exec, theme } from "herdr";
import { texts } from "./texts.js";

export default class OxolotlSetupNote extends View {
  init(_props, cx) {
    this.text = texts.en;
    // A check loads the mod once; it runs no program.
    if (checking()) return;
    cx.spawn(async (cx) => {
      this.text = await textsOfUser();
      cx.notify();
    });
  }

  render() {
    const t = theme();
    const x = this.text;
    return v_flex()
      .size_full()
      .p(14)
      .gap(8)
      .bg(t.background)
      .text_color(t.foreground)
      .text_size(13)
      .child(div().font_semibold().child(x.title))
      .child(div().child(x.run))
      .child(div().text_color(t.accent).child(x.install))
      .child(div().text_color(t.accent).child(x.init))
      .child(div().text_color(t.muted).child(x.open));
  }
}

/** German when the environment's locale says so, else English, as oxolotl's pane picks them. */
async function textsOfUser() {
  const answer = await exec("sh", [
    "-c",
    'printf %s "${LC_ALL:-${LC_MESSAGES:-$LANG}}"',
  ]);
  if (answer.code !== 0)
    throw new Error(
      `mods/oxolotl/main.js: sh could not print the locale (exit ${answer.code}): ${answer.stderr}. The note stays English.`,
    );
  return answer.stdout.split(/[-_.@]/)[0].toLowerCase() === "de"
    ? texts.de
    : texts.en;
}
