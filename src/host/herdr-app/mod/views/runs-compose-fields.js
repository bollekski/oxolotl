// Offer, ordered selection, pipeline, parameters and preconditions of the native composition.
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
import { frame, loadingNote, space } from "../ui.js";
import {
  action,
  actions,
  card,
  hint,
  labeledField,
  toneColor,
} from "./runs-controls.js";

export function compositionFields(t, x, view, draft, composition, wide) {
  const ui = {
    t,
    x,
    draft,
    press: (id, label, run, options) =>
      action(t, id, label, run, {
        ...options,
        disabled: draft.busy || options?.disabled === true,
      }),
    update: (next, cx) => composition.change(draft, next, cx),
    choosePipeline: (name, cx) => composition.selectPipeline(draft, name, cx),
    read: (entry, cx) => composition.read(draft, entry, cx),
    toggleParams: () => composition.toggleParams(draft),
  };
  const left = offers(ui, view);
  const right = v_flex()
    .gap(space.md)
    .min_w(frame.flexible)
    .children([
      picks(ui, view),
      pipeline(ui, view),
      parameters(ui, view),
      preconditions(ui, view.pre),
    ]);
  if (!wide) return v_flex().gap(space.md).child(left).child(right);
  return h_flex()
    .items_start()
    .gap(space.md)
    .child(left.flex_1())
    .child(right.flex_1());
}

function offers(ui, view) {
  const { t, x, draft, press, update, read } = ui;
  const c = x.compose;
  const box = card(t, c.offerLabel).child(
    labeledField(t, "runs-search", c.searchLabel, draft.search),
  );
  if (view.offerNote !== null) {
    box.child(hint(t, view.offerNote.text));
    if (view.offerNote.clear)
      box.child(
        actions().child(
          press("runs-clear-search", c.clearSearch, () => {
            draft.query = "";
            draft.search.set_value("");
            draft.search.focus();
          }),
        ),
      );
  }
  for (const { name, count, offers } of view.groups) {
    box.child(div().font_semibold().child(`${name} · ${count}`));
    for (const entry of offers) {
      const prefix =
        entry.chosen === "all" ? "☑" : entry.chosen === "some" ? "◩" : "☐";
      const label = `${prefix} ${entry.title} · ${entry.id}`;
      const row = actions().child(
        press(
          `runs-offer:${entry.id}`,
          label,
          (cx) => update(toggleOffer(draft.compose, entry.ids), cx),
          { selected: entry.chosen !== "none" },
        ),
      );
      if (entry.kind !== "parent")
        row.child(
          press(`runs-read:${entry.id}`, c.read.open(entry.title), (cx) =>
            read(entry, cx),
          ),
        );
      box.child(
        v_flex()
          .when(entry.kind === "child", (el) => el.pl(space.sm))
          .child(row)
          .when(entry.mark !== null, (el) =>
            el.child(
              div()
                .text_color(toneColor(t, entry.mark.tone))
                .child(entry.mark.text),
            ),
          ),
      );
    }
  }
  return box;
}

function toggled(x, label, selected) {
  return selected ? x.nativeRuns.on(label) : x.nativeRuns.off(label);
}

function picked(ui, pick, index, length) {
  const { t, x, draft, press, update } = ui;
  const c = x.compose;
  const changeOrder = (to, cx) =>
    update({ ...draft.compose, ids: move(draft.compose.ids, index, to) }, cx);
  return v_flex()
    .gap(space.xs)
    .child(div().child(`${pick.pos} · ${pick.title} · ${pick.id}`))
    .when(pick.mark !== null, (el) => el.child(hint(t, pick.mark)))
    .when(pick.why !== null, (el) =>
      el.child(div().text_color(t.blocked).child(pick.why)),
    )
    .child(
      actions().children(
        pick.chips.map(({ step, on }) =>
          press(
            `runs-pick:${pick.id}:${step}`,
            toggled(x, step, on),
            (cx) => update(toggleStep(draft.compose, step, pick.id), cx),
            { selected: on },
          ).tooltip(c.chipLabel(step, pick.title)),
        ),
      ),
    )
    .child(
      actions()
        .when(index > 0, (el) =>
          el.child(
            press(
              `runs-earlier:${pick.id}`,
              x.nativeRuns.earlier(pick.title),
              (cx) => changeOrder(index - 1, cx),
            ),
          ),
        )
        .when(index < length - 1, (el) =>
          el.child(
            press(
              `runs-later:${pick.id}`,
              x.nativeRuns.later(pick.title),
              (cx) => changeOrder(index + 1, cx),
            ),
          ),
        )
        .child(
          press(`runs-remove:${pick.id}`, c.remove(pick.title), (cx) =>
            update(toggle(draft.compose, pick.id), cx),
          ),
        ),
    );
}

function picks(ui, view) {
  const { t, x, draft, press, update } = ui;
  const c = x.compose;
  const box = card(t, `${c.picksTitle} · ${view.picks.length}`);
  if (view.dropped !== null) {
    box.child(
      actions().child(
        press("runs-dropped", view.dropped.text, () => {
          draft.showDropped = !draft.showDropped;
        }),
      ),
    );
    if (draft.showDropped)
      box.children(view.dropped.ids.map((id) => hint(t, id)));
  }
  if (view.picks.length === 0)
    return box.child(hint(t, `${c.noPicksTitle} ${c.noPicksHint}`));
  if (view.stepButtons.length > 0)
    box
      .child(hint(t, c.stepsPerItem))
      .child(
        actions().children(
          view.stepButtons.map(({ key, steps, label, action, all }) =>
            press(
              `runs-steps:${key}`,
              label,
              (cx) => update(toggleStepsAll(draft.compose, steps), cx),
              { selected: all },
            ).tooltip(action),
          ),
        ),
      );
  return box.children(
    view.picks.map((entry, index) =>
      picked(ui, entry, index, view.picks.length),
    ),
  );
}

function pipeline(ui, view) {
  const { t, x, draft, press, update, choosePipeline } = ui;
  const c = x.compose;
  const { worktree, parallel, pipeline } = draft.compose;
  return card(t, c.pipelineTitle)
    .child(
      actions().child(
        press(
          "runs-pipeline",
          pipeline === ""
            ? c.pipelineLabel
            : `${c.pipelineLabel} · ${pipeline}`,
          () => {
            draft.showPipelines = !draft.showPipelines;
          },
          { disabled: draft.offer.pipelines.length === 0 },
        ),
      ),
    )
    .when(draft.showPipelines, (el) =>
      el.child(
        actions().children(
          draft.offer.pipelines.map((name) =>
            press(
              `runs-pipeline:${name}`,
              name,
              (cx) => choosePipeline(name, cx),
              { selected: name === pipeline },
            ),
          ),
        ),
      ),
    )
    .when(view.steps.length > 0, (el) => el.child(hint(t, c.steps(view.steps))))
    .child(
      actions().child(
        press(
          "runs-worktree",
          toggled(x, c.worktree, worktree),
          (cx) => update({ ...draft.compose, worktree: !worktree }, cx),
          { selected: worktree },
        ),
      ),
    )
    .child(hint(t, c.worktreeHint))
    .when(worktree, (el) =>
      el
        .child(
          actions().child(
            press(
              "runs-parallel",
              toggled(x, c.parallel, parallel),
              (cx) => update({ ...draft.compose, parallel: !parallel }, cx),
              { selected: parallel },
            ),
          ),
        )
        .child(hint(t, c.parallelHint)),
    );
}

function setupField(ui, row, field, label, options) {
  const { t, x, draft, press, update } = ui;
  const key = `setup:${row.id}:${field}`;
  const input = draft.fields.get(key);
  const control = labeledField(t, key, label, input);
  if (options.length === 0) return control;
  const expanded = draft.setupOptions === key;
  return control
    .child(
      actions().child(
        press(
          `${key}:options`,
          expanded ? x.compose.collapse : x.start.showOptions(label),
          () => {
            draft.setupOptions = expanded ? null : key;
          },
        ),
      ),
    )
    .when(expanded, (el) =>
      el.child(
        actions().children(
          options.map((value) =>
            press(`${key}:${value}`, value, (cx) => {
              draft.setupOptions = null;
              input.set_value(value);
              update(
                typeSetup(draft.compose, row.id, {
                  model: row.model,
                  effort: row.effort,
                  [field]: value,
                }),
                cx,
              );
            }),
          ),
        ),
      ),
    );
}

function parameters(ui, view) {
  const { t, x, draft, press, toggleParams } = ui;
  const c = x.compose;
  const box = card(t, c.paramsTitle).child(
    actions().child(
      press(
        "runs-params",
        draft.showParams
          ? `${c.collapse} · ${c.paramsTitle}`
          : `${c.change} · ${c.paramsTitle}`,
        toggleParams,
      ),
    ),
  );
  if (!draft.showParams)
    return box.child(
      hint(t, view.tags.length === 0 ? c.noTags : view.tags.join(" · ")),
    );
  box.child(labeledField(t, "runs-max", c.max, draft.fields.get("max")));
  if (view.setups.length === 0) return box;
  return box
    .child(hint(t, c.setupsTitle))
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
          .child(setupField(ui, row, "model", x.start.modelLabel, row.models))
          .child(
            row.efforts === null
              ? hint(t, x.start.noEffort(x.agentName(row.agent)))
              : setupField(ui, row, "effort", x.start.effortLabel, row.efforts),
          ),
      ),
    );
}

function preconditions(ui, pre) {
  const { t, x, draft, press } = ui;
  const c = x.compose;
  if (pre.kind === "none") return div();
  const box = card(t, c.preTitle);
  if (pre.kind === "checking") return box.child(loadingNote(t, c.checking));
  if (pre.kind === "bad")
    return box.child(div().text_color(t.blocked).child(pre.text));
  if (pre.metText !== null)
    box.child(
      actions().child(
        press(
          "runs-met",
          `${draft.showMet ? c.preHide : c.preShow} · ${pre.metText}`,
          () => {
            draft.showMet = !draft.showMet;
          },
        ),
      ),
    );
  const rows = draft.showMet ? [...pre.missing, ...pre.met] : pre.missing;
  return box.children(
    rows.map(({ label, ok, reason }) =>
      v_flex()
        .child(
          div()
            .text_color(ok ? t.done : t.blocked)
            .child(label),
        )
        .when(reason !== null, (el) => el.child(hint(t, reason))),
    ),
  );
}
