// The view "pipelines" of the pane (story portable-views/130-native-forms), the native counterpart of
// src/host/plugin-ui/pipelines/. A stand-in until that story: it asks the facade the HTML view's first request and
// shows loading and error through ui.js; its content is a note that the view is not drawn yet.

import { div } from "gpui-kit";
import { Loading } from "../load.js";
import { stateOf } from "../ui.js";

export class PipelinesView {
  constructor(pane) {
    this.facade = pane.facade;
    this.data = new Loading();
    this.started = false;
  }

  show(cx) {
    if (this.started) return;
    this.started = true;
    this.load(cx);
  }

  load(cx) {
    cx.spawn(async (cx) => {
      await this.data.run(
        () => this.facade.request("pipelines.setups", { project: null }),
        () => false,
      );
      cx.notify();
    });
  }

  render(t, x) {
    return stateOf(t, this.data, {
      loading: x.pane.loadingView,
      error: {
        title: x.pane.viewFailed,
        next: x.pane.viewFailedNext,
        retry: {
          id: "pipelines-retry",
          label: x.pane.retry,
          run: (cx) => this.load(cx),
        },
      },
      empty: () => div(),
      content: () => div().text_color(t.muted).child(x.pane.pending),
    });
  }

  key(event, cx) {
    if (event.key !== "enter" || this.data.state.kind !== "error") return false;
    this.load(cx);
    return true;
  }
}
