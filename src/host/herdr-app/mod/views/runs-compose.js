// A native composition keeps its draft while the facade reads offers, checks and item text.

import { InputState, TextView, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  checkedPipeline,
  compositionView,
  prefill,
  previewRequest,
  requests,
  runsRequests,
  takenIds,
  typeSetup,
  workspaceCause,
} from "../bridge/runs.js";
import { messageOf } from "../message.js";
import {
  action,
  actions,
  errorNote,
  frame,
  gap,
  hint,
  loadingNote,
  pageHead,
  quietAction,
  space,
  toolbar,
  type,
} from "../ui.js";
import { compositionFields } from "./runs-compose-fields.js";

const project = { project: null };
const CHECK_DELAY_MS = 150;

function checkKey(compose) {
  return JSON.stringify([takenIds(compose), previewRequest(compose)]);
}

export class RunComposition {
  constructor(facade, started, focusPane) {
    this.facade = facade;
    this.started = started;
    this.focusPane = focusPane;
    this.draft = null;
    this.last = null;
  }

  get opened() {
    return this.draft !== null;
  }

  open(cx, x) {
    const draft = {
      x,
      offer: null,
      compose: null,
      dropped: [],
      checks: null,
      pipeline: checkedPipeline(null),
      preview: null,
      drag: null,
      grips: new Map(),
      checkRevision: 0,
      fields: new Map(),
      reading: null,
      result: null,
      busy: false,
      showParams: false,
      showMet: false,
      showDropped: false,
      showPipelines: false,
      query: "",
    };
    this.draft = draft;
    this.loadOffer(draft, cx);
  }

  loadOffer(draft, cx) {
    draft.offer = null;
    cx.spawn(async (cx) => {
      const offer = await this.request(
        runsRequests.runsOffer,
        project,
        draft.x,
      );
      if (this.draft !== draft) return;
      draft.offer = offer;
      if (offer.kind === "offer") {
        Object.assign(
          draft,
          prefill(this.last, offer.items, offer.pipelines, offer.worktree),
        );
        for (const { id } of offer.items)
          draft.grips.set(id, cx.focus_handle());
        draft.search = this.input(
          draft,
          "search",
          draft.x.compose.searchLabel,
          "",
          (query) => {
            draft.query = query;
          },
        );
        this.check(draft, cx);
      }
      cx.notify();
      if (offer.kind === "offer") draft.search.focus();
    });
  }

  async request(method, input, x, cx) {
    try {
      const answer = await this.facade.request(method, input, cx);
      return answer.kind === "no-workspace"
        ? { kind: "error", cause: workspaceCause(answer.problem, x) }
        : answer;
    } catch (error) {
      return { kind: "error", cause: messageOf(error) };
    }
  }

  input(draft, id, label, value, change) {
    const input = InputState.new({ placeholder: label, value });
    input.on("change", (_event, cx) => {
      if (this.draft !== draft || draft.busy) return;
      change(input.value(), cx);
      cx.notify();
    });
    draft.fields.set(id, input);
    return input;
  }

  selectPipeline(draft, pipeline, cx) {
    draft.compose = { ...draft.compose, pipeline, off: {}, setups: {} };
    draft.showPipelines = false;
    this.focusPane();
    draft.pipeline = checkedPipeline(null);
    this.clearSetupFields(draft);
    this.check(draft, cx);
  }

  clearSetupFields(draft) {
    for (const [id, input] of draft.fields) {
      if (!id.startsWith("setup:")) continue;
      input.release();
      draft.fields.delete(id);
    }
  }

  change(draft, compose, cx) {
    if (draft.busy) return;
    const previous = checkKey(draft.compose);
    draft.compose = compose;
    if (previous !== checkKey(compose)) this.check(draft, cx);
  }

  /** The button that asks goes while the check is out, so the pane takes the keyboard. */
  checkAgain(draft, cx) {
    this.focusPane();
    this.check(draft, cx);
  }

  check(draft, cx) {
    draft.checks = null;
    draft.preview = null;
    const revision = ++draft.checkRevision;
    const input = {
      ...project,
      items: takenIds(draft.compose),
      pipeline: draft.compose.pipeline,
    };
    cx.timer.after(CHECK_DELAY_MS, (cx) => {
      if (!this.isCurrent(draft, revision)) return;
      cx.spawn(async (cx) => {
        const runs = previewRequest(draft.compose);
        const [checks, preview] = await Promise.all([
          this.request(runsRequests.runsCheck, input, draft.x),
          runs === null
            ? null
            : this.request(
                runsRequests.runsPreview,
                { ...project, ...runs },
                draft.x,
              ),
        ]);
        if (!this.isCurrent(draft, revision)) return;
        draft.checks = checks;
        draft.pipeline = checkedPipeline(checks);
        draft.preview = preview;
        if (draft.showParams) this.prepareFields(draft);
        cx.notify();
      });
    });
  }

  isCurrent(draft, revision) {
    return this.draft === draft && draft.checkRevision === revision;
  }

  view(draft) {
    const { items, agents } = draft.offer;
    return compositionView(
      {
        items,
        offers: agents.kind === "agents" ? agents.agents : [],
        dropped: draft.dropped,
        compose: draft.compose,
        ...draft.pipeline,
        checks: draft.checks,
        query: draft.query,
      },
      draft.preview,
      draft.x,
    );
  }

  toggleParams(draft) {
    draft.showParams = !draft.showParams;
    if (draft.showParams) this.prepareFields(draft);
  }

  prepareFields(draft) {
    const view = this.view(draft);
    this.prepareField(
      draft,
      "max",
      draft.x.compose.max,
      draft.compose.max,
      (max, cx) => {
        this.change(draft, { ...draft.compose, max }, cx);
      },
    );
    for (const row of view.setups) {
      for (const [field, label] of [
        ["model", draft.x.start.modelLabel],
        ["effort", draft.x.start.effortLabel],
      ]) {
        this.prepareField(
          draft,
          `setup:${row.id}:${field}`,
          label,
          row[field],
          (value, cx) => {
            const setup = {
              model: row.model,
              effort: row.effort,
              ...draft.compose.setups[row.id],
              [field]: value,
            };
            this.change(draft, typeSetup(draft.compose, row.id, setup), cx);
          },
        );
      }
    }
  }

  prepareField(draft, id, label, value, change) {
    if (!draft.fields.has(id)) this.input(draft, id, label, value, change);
  }

  read(draft, entry, cx) {
    const reading = {
      id: entry.id,
      title: entry.title,
      answer: null,
      editError: null,
      editing: false,
    };
    draft.reading = reading;
    this.focusPane();
    cx.spawn(async (cx) => {
      reading.answer = await this.request(
        runsRequests.runsRead,
        { ...project, id: entry.id },
        draft.x,
      );
      if (this.draft === draft && draft.reading === reading) cx.notify();
    });
  }

  edit(draft, reading, cx) {
    if (reading.editing) return;
    reading.editing = true;
    reading.editError = null;
    cx.spawn(async (cx) => {
      const answer = await this.request(
        requests.itemOpen,
        { ...project, id: reading.id },
        draft.x,
      );
      reading.editing = false;
      if (answer.kind === "error") reading.editError = answer.cause;
      if (this.draft === draft && draft.reading === reading) cx.notify();
    });
  }

  start(draft, cx) {
    const view = this.view(draft);
    if (draft.busy || draft.drag !== null || !view.canStart) return;
    const request = view.request;
    draft.busy = true;
    draft.result = null;
    cx.spawn(async (cx) => {
      const answer = await this.request(
        runsRequests.runsStart,
        { ...project, ...request },
        draft.x,
        cx,
      );
      draft.busy = false;
      if (answer.kind === "started") {
        const { items, pipeline, only, max } = request;
        this.last = { items, pipeline, only, max };
        this.close();
        this.started(answer.runId, cx);
      } else if (answer.kind !== "cancelled") {
        draft.result =
          answer.kind === "runner-failed" && answer.code !== null
            ? draft.x.nativeRuns.runnerAnswered(answer.code, answer.cause)
            : answer.cause;
        this.check(draft, cx);
      }
      cx.notify();
    });
  }

  close() {
    const draft = this.draft;
    if (draft.busy) return;
    this.draft = null;
    this.focusPane();
    for (const input of draft.fields.values()) input.release();
  }

  closeReader(draft) {
    draft.reading = null;
    draft.search.focus();
  }

  key(event) {
    if (event.key !== "escape" || this.draft.busy) return false;
    if (this.draft.reading !== null) this.closeReader(this.draft);
    else this.close();
    return true;
  }

  render(t, x, wide) {
    const draft = this.draft;
    if (draft.reading !== null) return this.reader(t, x, draft);
    const c = x.compose;
    const cancel = action(t, "runs-cancel", c.cancel, () => this.close(), {
      disabled: draft.busy,
    });
    const body = v_flex()
      .gap(space.md)
      .min_w(frame.flexible)
      .child(pageHead(c.title));
    if (draft.offer === null)
      return body
        .child(loadingNote(t, c.loading))
        .child(toolbar(gap(), cancel));
    if (draft.offer.kind === "error")
      return body
        .child(
          errorNote(t, {
            title: c.offerErrorTitle,
            detail: draft.offer.cause,
            next: x.pane.viewFailedNext,
            retry: null,
          }),
        )
        .child(
          toolbar(
            gap(),
            cancel,
            action(t, "runs-offer-retry", x.pane.retry, (cx) =>
              this.loadOffer(draft, cx),
            ),
          ),
        );
    const view = this.view(draft);
    body.child(compositionFields(t, x, view, draft, this, wide));
    if (draft.result !== null)
      body.child(
        errorNote(t, {
          title: c.errorTitle,
          detail: draft.result,
          next: x.start.retryStart,
          retry: null,
        }),
      );
    return body.child(
      toolbar(
        div()
          .min_w(frame.flexible)
          .text_size(type.meta)
          .text_color(view.footBad ? t.blocked : t.muted)
          .child(view.foot),
        gap(),
        cancel,
        action(
          t,
          "runs-start",
          draft.busy
            ? c.starting
            : view.starts.kind === "runs" && view.starts.runs.length > 1
              ? c.startMany
              : c.start,
          (cx) => this.start(draft, cx),
          {
            primary: true,
            disabled: draft.busy || draft.drag !== null || !view.canStart,
          },
        ),
      ),
    );
  }

  reader(t, x, draft) {
    const r = x.compose.read;
    const reading = draft.reading;
    const answer = reading.answer;
    const back = quietAction(t, {
      id: "runs-reader-back",
      label: r.back,
      glyph: "chevron-left",
      run: () => this.closeReader(draft),
    });
    const pane = v_flex()
      .gap(space.md)
      .min_w(frame.flexible)
      .child(toolbar(back))
      .child(pageHead(r.region(reading.title)));
    if (answer === null) return pane.child(loadingNote(t, r.loading));
    if (answer.kind === "error")
      return pane
        .child(
          errorNote(t, {
            title: r.errorTitle,
            detail: answer.cause,
            next: r.errorHint,
            retry: null,
          }),
        )
        .child(
          actions().child(
            action(t, "runs-reader-retry", r.retry, (cx) =>
              this.read(draft, reading, cx),
            ),
          ),
        );
    return pane
      .child(
        actions().child(
          action(
            t,
            "runs-reader-edit",
            r.editor,
            (cx) => this.edit(draft, reading, cx),
            { disabled: reading.editing },
          ),
        ),
      )
      .when(reading.editError !== null, (el) =>
        el.child(
          errorNote(t, {
            title: r.editorTitle,
            detail: reading.editError,
            next: x.pane.viewFailedNext,
            retry: null,
          }),
        ),
      )
      .child(
        answer.text.trim() === ""
          ? hint(t, `${r.emptyTitle} · ${r.emptyHint}`)
          : TextView.markdown("runs-read", answer.text)
              .raw_html(false)
              .on_link_click(() => {})
              .min_w(frame.flexible),
      );
  }
}
