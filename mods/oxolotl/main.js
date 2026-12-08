// The files oxolotl's herdr app gallery entry carries (RECIPE.md at the repository root). The
// pane itself comes with the command line: `oxo init` replaces this folder with it
// (src/host/herdr-app/). Copied by hand, this note names that step.

import { v_flex } from "gpui-base";
import { div, View } from "gpui-kit";
import { theme } from "herdr";

export default class OxolotlSetupNote extends View {
  render() {
    const t = theme();
    return v_flex()
      .size_full()
      .p(14)
      .gap(8)
      .bg(t.background)
      .text_color(t.foreground)
      .text_size(13)
      .child(div().font_semibold().child("oxolotl is not installed yet"))
      .child(
        div().child(
          "In a terminal of the herdr app, in your project's folder, run:",
        ),
      )
      .child(div().text_color(t.accent).child("npm install -g oxolotl"))
      .child(div().text_color(t.accent).child("oxo init"))
      .child(
        div()
          .text_color(t.muted)
          .child('Then open "oxolotl" in the command palette.'),
      );
  }
}
