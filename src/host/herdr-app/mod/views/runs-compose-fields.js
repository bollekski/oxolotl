// Offer, ordered selection, pipeline, parameters and preconditions of the native composition:
// each a framed region of one-line rows, as in the page "Compose run" of the HTML view.
import { h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  move,
  toggle,
  toggleOffer,
  toggleStep,
  toggleStepsAll,
  typeSetup,
} from "../bridge/runs.js";
import {
  chip,
  control,
  foldLane,
  frame,
  hint,
  icon,
  inset,
  labeledField,
  line,
  lineTitle,
  loadingNote,
  mark,
  quietAction,
  region,
  regionHead,
  space,
  stateSign,
  textField,
  tick,
  toneColor,
} from "../ui.js";

export function compositionFields(t, x, view, draft, composition, wide) {
  const ui = {
    t,
    x,
    draft,
    update: (next, cx) => composition.change(draft, next, cx),
    choosePipeline: (name, cx) => composition.selectPipeline(draft, name, cx),
    read: (entry, cx) => composition.read(draft, entry, cx),
    toggleParams: () => composition.toggleParams(draft),
    checkAgain: (cx) => composition.checkAgain(draft, cx),
  };
  const left = offers(ui, view);
  const right = picks(ui, view);
  const selection = wide
    ? h_flex()
        .items_start()
        .gap(space.md)
        .child(left.flex_1())
        .child(right.flex_1())
    : v_flex().gap(space.md).child(left).child(right);
  return v_flex()
    .gap(space.md)
    .min_w(frame.flexible)
    .child(selection)
    .child(pipeline(ui, view))
    .child(parameters(ui, view))
    .when(view.starts.kind !== "none" || view.pre.kind !== "none", (el) =>
      el.child(preview(ui, view)),
    );
}

/** A small button with only a glyph, named in its tooltip; disabled while a start waits. */
function glyphButton(ui, id, glyph, label, run) {
  return control(ui.t, {
    id,
    label,
    run,
    glyph,
    variant: "icon",
    compact: true,
    disabled: ui.draft.busy,
  });
}

/** A row that switches with a click, its box at the lead, its hint below. */
function switchLine(ui, id, { label, on, set, note }) {
  const { t, draft } = ui;
  return v_flex()
    .child(
      line(t, id, {
        depth: 0,
        selected: false,
        lead: [foldLane(t, `${id}-fold`, null), tick(t, on ? "all" : "none")],
        title: lineTitle(t, label, { strong: false, quiet: false }),
        after: [],
        trailing: [],
        select: draft.busy ? null : set,
      }),
    )
    .child(inset(hint(t, note)));
}

function offers(ui, view) {
  const { t, x, draft, update, read } = ui;
  const c = x.compose;
  const box = region(t).child(
    inset(
      textField(t, draft.search)
        .id("runs-search")
        .accessibility_label(c.searchLabel),
    ),
  );
  if (view.offerNote !== null)
    box.child(
      inset(
        hint(t, view.offerNote.text),
        view.offerNote.clear
          ? quietAction(t, {
              id: "runs-clear-search",
              label: c.clearSearch,
              run: () => {
                draft.query = "";
                draft.search.set_value("");
                draft.search.focus();
              },
            })
          : null,
      ),
    );
  for (const { name, count, offers } of view.groups) {
    box.child(regionHead(t, name, count, null));
    for (const entry of offers)
      box.child(
        line(t, `runs-offer:${entry.id}`, {
          depth: entry.kind === "child" ? 1 : 0,
          selected: entry.chosen !== "none",
          lead: [tick(t, entry.chosen)],
          title: lineTitle(t, entry.title, {
            strong: entry.kind === "parent",
            quiet: false,
          }),
          after: [mark(t, entry.id)],
          trailing: [
            entry.mark === null
              ? null
              : mark(t, entry.mark.text, toneColor(t, entry.mark.tone)),
            entry.kind === "parent"
              ? null
              : glyphButton(
                  ui,
                  `runs-read:${entry.id}`,
                  "file-text",
                  c.read.open(entry.title),
                  (cx) => read(entry, cx),
                ),
          ].filter((part) => part !== null),
          select: draft.busy
            ? null
            : (cx) => update(toggleOffer(draft.compose, entry.ids), cx),
        }),
      );
  }
  return box;
}

function toggled(x, label, selected) {
  return selected ? x.nativeRuns.on(label) : x.nativeRuns.off(label);
}

function grip(ui, pick, index, changeOrder) {
  const { t, x, draft } = ui;
  const label = x.compose.grip(pick.title);
  const focus = draft.grips.get(pick.id);
  return div()
    .id(`runs-grip:${pick.id}`)
    .size(frame.compact)
    .flex_none()
    .flex()
    .items_center()
    .justify_center()
    .child(icon("grip-vertical", t.muted))
    .tooltip(label)
    .accessibility_label(label)
    .when(!draft.busy, (el) =>
      el
        .track_focus(focus)
        .tab_stop(true)
        .cursor_grab()
        .hover((style) => style.bg(t.hover))
        .focus((style) => style.border_1().border_color(t.accent))
        .on_key_down((event, cx) => {
          if (event.key !== "up" && event.key !== "down") return;
          cx.stop_propagation();
          changeOrder(index + (event.key === "up" ? -1 : 1), cx);
          cx.notify();
        })
        .on_mouse_down("left", (_, cx) => {
          focus.focus();
          draft.drag = pick.id;
          cx.notify();
        }),
    );
}

// A redraw can move the grip out from under the pointer. Hit-test the current rows in the window.
function dragOver(ui, index, event, cx) {
  const { draft, update } = ui;
  const { x, y } = event.local_position;
  if (x < 0 || y < 0 || x >= event.bounds.width || y >= event.bounds.height)
    return;
  const { ids } = draft.compose;
  const from = ids.indexOf(draft.drag);
  if (from < 0 || from === index) return;
  update({ ...draft.compose, ids: move(ids, from, index) }, cx);
  cx.notify();
}

// A control that is no longer drawn takes the keyboard with it, so its focus moves on first.
function moveByButton({ draft }, pick, to, length, changeOrder, cx) {
  if (to === 0 || to === length - 1) draft.grips.get(pick.id).focus();
  changeOrder(to, cx);
}

function remove({ draft, update }, pick, index, cx) {
  const { ids } = draft.compose;
  const neighbor = ids[index + 1] ?? ids[index - 1];
  if (neighbor === undefined) draft.search.focus();
  else draft.grips.get(neighbor).focus();
  update(toggle(draft.compose, pick.id), cx);
}

function picked(ui, pick, index, length) {
  const { t, x, draft, update } = ui;
  const c = x.compose;
  const changeOrder = (to, cx) =>
    update({ ...draft.compose, ids: move(draft.compose.ids, index, to) }, cx);
  const moveTo = (to) => (cx) =>
    moveByButton(ui, pick, to, length, changeOrder, cx);
  const chips = pick.chips.map(({ step, on }) =>
    chip(t, {
      id: `runs-pick:${pick.id}:${step}`,
      label: step,
      count: null,
      selected: on,
      hint: `${c.chipLabel(step, pick.title)}: ${toggled(x, step, on)}`,
      run: (cx) => update(toggleStep(draft.compose, step, pick.id), cx),
    }),
  );
  const moves = [
    index > 0
      ? glyphButton(
          ui,
          `runs-earlier:${pick.id}`,
          "arrow-up",
          x.nativeRuns.earlier(pick.title),
          moveTo(index - 1),
        )
      : null,
    index < length - 1
      ? glyphButton(
          ui,
          `runs-later:${pick.id}`,
          "arrow-down",
          x.nativeRuns.later(pick.title),
          moveTo(index + 1),
        )
      : null,
    glyphButton(ui, `runs-remove:${pick.id}`, "x", c.remove(pick.title), (cx) =>
      remove(ui, pick, index, cx),
    ),
  ].filter((part) => part !== null);
  return v_flex()
    .child(
      line(t, `runs-picked:${pick.id}`, {
        depth: 0,
        selected: draft.drag === pick.id,
        lead: [grip(ui, pick, index, changeOrder), mark(t, String(pick.pos))],
        title: lineTitle(t, pick.title, { strong: false, quiet: false }),
        after: [mark(t, pick.id)],
        trailing: [
          ...(pick.mark === null ? [] : [mark(t, pick.mark)]),
          ...chips,
          ...moves,
        ],
        select: null,
      }),
    )
    .when(draft.drag !== null, (el) =>
      el.on_window_mouse_move((event, cx) => dragOver(ui, index, event, cx)),
    )
    .when(pick.why !== null, (el) =>
      el.child(inset(div().text_color(t.blocked).child(pick.why))),
    );
}

function picks(ui, view) {
  const { t, x, draft, update } = ui;
  const c = x.compose;
  const box = region(t).child(
    regionHead(
      t,
      c.picksTitle,
      view.picks.length,
      view.picks.length > 1 ? c.reorderHint : null,
    ),
  );
  if (view.dropped !== null) {
    box.child(
      inset(
        quietAction(t, {
          id: "runs-dropped",
          label: view.dropped.text,
          glyph: draft.showDropped ? "chevron-down" : "chevron-right",
          run: () => {
            draft.showDropped = !draft.showDropped;
          },
        }),
        ...(draft.showDropped ? view.dropped.ids.map((id) => hint(t, id)) : []),
      ),
    );
  }
  if (view.picks.length === 0)
    return box.child(
      inset(div().child(c.noPicksTitle), hint(t, c.noPicksHint)),
    );
  if (view.stepButtons.length > 0)
    box.child(
      inset(
        h_flex()
          .flex_wrap()
          .items_center()
          .gap(space.sm)
          .child(hint(t, c.stepsPerItem))
          .children(
            view.stepButtons.map(({ key, steps, label, action, all }) =>
              chip(t, {
                id: `runs-steps:${key}`,
                label,
                count: null,
                selected: all,
                hint: action,
                run: (cx) => update(toggleStepsAll(draft.compose, steps), cx),
              }),
            ),
          ),
      ),
    );
  box.on_window_mouse_up("left", (_, cx) => {
    if (draft.drag === null) return;
    draft.drag = null;
    cx.notify();
  });
  return box.children(
    view.picks.map((entry, index) =>
      picked(ui, entry, index, view.picks.length),
    ),
  );
}

function pipeline(ui, view) {
  const { t, x, draft, update, choosePipeline } = ui;
  const c = x.compose;
  const { worktree, parallel, pipeline } = draft.compose;
  const choosable = draft.offer.pipelines.length > 0 && !draft.busy;
  const box = region(t)
    .child(regionHead(t, c.pipelineTitle, null, null))
    .child(
      line(t, "runs-pipeline", {
        depth: 0,
        selected: false,
        lead: [
          foldLane(t, "runs-pipeline-fold", {
            open: draft.showPipelines,
            run: null,
            hint: c.pipelineLabel,
          }),
          icon("workflow", t.muted),
        ],
        title: lineTitle(t, c.pipelineLabel, { strong: false, quiet: false }),
        after: [],
        trailing: pipeline === "" ? [] : [mark(t, pipeline)],
        select: choosable
          ? () => {
              draft.showPipelines = !draft.showPipelines;
            }
          : null,
      }),
    );
  if (draft.showPipelines)
    box.children(
      draft.offer.pipelines.map((name) =>
        line(t, `runs-pipeline:${name}`, {
          depth: 1,
          selected: name === pipeline,
          lead: [],
          title: lineTitle(t, name, { strong: false, quiet: false }),
          after: [],
          trailing: [],
          select: (cx) => choosePipeline(name, cx),
        }),
      ),
    );
  if (view.steps.length > 0) box.child(inset(hint(t, c.steps(view.steps))));
  box.child(
    switchLine(ui, "runs-worktree", {
      label: c.worktree,
      on: worktree,
      note: c.worktreeHint,
      set: (cx) => update({ ...draft.compose, worktree: !worktree }, cx),
    }),
  );
  if (worktree)
    box.child(
      switchLine(ui, "runs-parallel", {
        label: c.parallel,
        on: parallel,
        note: c.parallelHint,
        set: (cx) => update({ ...draft.compose, parallel: !parallel }, cx),
      }),
    );
  return box;
}

function setupField(ui, row, field, label, options) {
  const { t, x, draft } = ui;
  const key = `setup:${row.id}:${field}`;
  const input = draft.fields.get(key);
  const text = textField(t, input).id(key).accessibility_label(label).flex_1();
  const expanded = draft.setupOptions === key;
  // As the HTML view's combobox: the field, and an arrow beside it that shows the runner's offers.
  const toggleOffers =
    options.length === 0
      ? null
      : glyphButton(
          ui,
          `${key}:options`,
          expanded ? "chevron-up" : "chevron-down",
          expanded ? x.compose.collapse : x.start.showOptions(label),
          () => {
            draft.setupOptions = expanded ? null : key;
          },
        );
  return v_flex()
    .gap(space.xxs)
    .flex_1()
    .min_w(frame.cell)
    .child(hint(t, label))
    .child(
      h_flex()
        .items_center()
        .gap(space.xs)
        .child(text)
        .when(toggleOffers !== null, (el) => el.child(toggleOffers)),
    )
    .when(expanded, (el) =>
      el.child(
        h_flex()
          .flex_wrap()
          .gap(space.xs)
          .children(
            options.map((value) =>
              chip(t, {
                id: `${key}:${value}`,
                label: value,
                count: null,
                selected: input.value() === value,
                run: (cx) => {
                  draft.setupOptions = null;
                  input.set_value(value);
                  input.focus();
                  update(
                    typeSetup(draft.compose, row.id, {
                      model: row.model,
                      effort: row.effort,
                      [field]: value,
                    }),
                    cx,
                  );
                },
              }),
            ),
          ),
      ),
    );
}

function parameters(ui, view) {
  const { t, x, draft, toggleParams } = ui;
  const c = x.compose;
  const summary = view.tags.length === 0 ? c.noTags : view.tags.join(" · ");
  const box = region(t).child(
    line(t, "runs-params", {
      depth: 0,
      selected: false,
      lead: [
        foldLane(t, "runs-params-fold", {
          open: draft.showParams,
          run: null,
          hint: draft.showParams ? c.collapse : c.change,
        }),
        icon("settings", t.muted),
      ],
      title: lineTitle(t, c.paramsTitle, { strong: true, quiet: false }),
      after: [],
      trailing: draft.showParams ? [] : [mark(t, summary)],
      select: draft.busy ? null : toggleParams,
    }),
  );
  if (!draft.showParams) return box;
  const fields = inset(
    labeledField(t, "runs-max", c.max, draft.fields.get("max")),
  );
  if (view.setups.length > 0)
    fields
      .child(div().font_semibold().child(c.setupsTitle))
      .child(hint(t, c.setupsHint))
      .children(
        view.setups.map((row) =>
          v_flex()
            .gap(space.xs)
            .child(
              div().child(
                `${row.kind === "fix" ? x.start.fixStep(row.id) : row.id} · ${x.agentName(row.agent)}`,
              ),
            )
            .child(
              // As the HTML view's grid: model and effort side by side, stacked on a narrow pane.
              h_flex()
                .flex_wrap()
                .items_start()
                .gap(space.sm)
                .child(
                  setupField(ui, row, "model", x.start.modelLabel, row.models),
                )
                .child(
                  row.efforts === null
                    ? v_flex()
                        .flex_1()
                        .min_w(frame.cell)
                        .child(
                          hint(t, x.start.noEffort(x.agentName(row.agent))),
                        )
                    : setupField(
                        ui,
                        row,
                        "effort",
                        x.start.effortLabel,
                        row.efforts,
                      ),
                ),
            ),
        ),
      );
  return box.child(fields);
}

function preview(ui, { starts, pre }) {
  const { t, x, checkAgain } = ui;
  const c = x.compose;
  const runs = starts.kind === "runs" ? starts : null;
  const box = region(t).child(
    regionHead(t, c.previewTitle, null, runs?.count ?? null),
  );
  if (runs !== null) {
    for (const run of runs.runs) {
      box.child(
        inset(
          div().font_semibold().child(run.title),
          hint(t, run.place),
          v_flex()
            .gap(space.xxs)
            .children(
              run.items.map((item, i) => div().child(`${i + 1}. ${item}`)),
            ),
        ),
      );
    }
  }
  if (starts.kind === "checking" || pre.kind === "checking")
    return box.child(inset(loadingNote(t, c.checking)));
  const causes = new Set(
    [starts, pre].flatMap((answer) =>
      answer.kind === "bad" ? [answer.text] : [],
    ),
  );
  if (causes.size > 0)
    box.child(
      inset(
        ...[...causes].map((text) => div().text_color(t.blocked).child(text)),
        h_flex().child(
          quietAction(t, {
            id: "runs-check-again",
            label: c.checkAgain,
            run: checkAgain,
          }),
        ),
      ),
    );
  if (pre.kind === "list") conditions(ui, pre, box);
  if (runs !== null && runs.unreviewed !== null)
    box.child(inset(hint(t, runs.unreviewed)));
  return box;
}

function conditions(ui, pre, box) {
  const { t, x, draft } = ui;
  const c = x.compose;
  box.children(conditionRows(ui, pre.missing));
  if (pre.metText !== null)
    box.child(
      inset(
        hint(t, `${c.preTitle}: ${pre.metText}`),
        h_flex().child(
          quietAction(t, {
            id: "runs-met",
            label: draft.showMet ? c.preHide : c.preShow,
            glyph: draft.showMet ? "chevron-down" : "chevron-right",
            run: () => {
              draft.showMet = !draft.showMet;
            },
          }),
        ),
      ),
    );
  if (draft.showMet) box.children(conditionRows(ui, pre.met));
}

function conditionRows({ t, x }, rows) {
  const c = x.compose;
  return rows.map(({ label, ok, reason }, index) =>
    inset(
      h_flex()
        .gap(space.sm)
        .items_start()
        .child(
          stateSign(
            t,
            `runs-pre-sign:${ok}:${index}`,
            ok ? "success" : "danger",
            ok ? c.preOk : c.preMissing,
          ),
        )
        .child(div().flex_1().min_w(frame.flexible).child(label)),
      reason === null ? null : hint(t, reason),
    ),
  );
}
