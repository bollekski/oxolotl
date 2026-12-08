import { v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  markLabel,
  ROOT_KEY,
  requirementRequests,
  workspaceCause,
} from "../bridge/list.js";
import { frame, loadingNote, radius, space, textField } from "../ui.js";
import { controls, listButton, quiet } from "./list-controls.js";

/** The deepest tree level that still indents a row; deeper rows line up with it. */
const MAX_INDENT_DEPTH = 4;

export function renderList(t, x, view, model) {
  const r = x.requirements;
  const { list, tabs, filtered } = model;
  const page = v_flex()
    .w_full()
    .min_w(frame.flexible)
    .gap(space.sm)
    .child(
      controls(
        tabs.map(({ key, open }) =>
          listButton(
            t,
            `list-tab-${key}`,
            `${r.tabs[key]} ${open}`,
            (cx) => view.change({ kind: "tab", tab: key }, cx),
            { selected: list.tab === key },
          ),
        ),
      ),
    )
    .child(controls(headActions(t, x, view, model)));
  if (list.tab === "tree") {
    page
      .child(quiet(t, r.search))
      .child(
        textField(t, view.search)
          .id("list-search")
          .tab_stop(true)
          .tooltip(r.searchLabel),
      )
      .child(
        controls(
          model.chips.map(({ key, count }) =>
            listButton(
              t,
              `list-chip-${key}`,
              `${r.chips[key]} ${count}`,
              (cx) => view.change({ kind: "chip", chip: key }, cx),
              { selected: model.chip === key, hint: r.chipHint },
            ),
          ),
        ),
      );
  }
  if (model.findingsOpen) page.child(findings(t, x, view, model.details));
  if (model.failure !== null) {
    const { act, cause, subject } = model.failure;
    const title =
      act === "sourceControl" ? r.failed.sourceControl : r.failed[act](subject);
    page.child(failure(t, title, cause));
  }
  if (view.action !== null) page.child(loadingNote(t, r.native.pending));
  if (list.rows.length === 0) {
    page.child(
      quiet(t, filtered && list.tab === "tree" ? r.noMatch : r.empty[list.tab]),
    );
  } else {
    page.child(listRows(t, x, view, list, filtered));
  }
  if (list.tab === "tree" && list.rootFinished !== null) {
    page.child(controls([finished(t, x, view, list.rootFinished, ROOT_KEY)]));
  }
  if (list.tab === "todos" && list.finished !== null) {
    page.child(controls([finished(t, x, view, list.finished, null)]));
  }
  return page;
}

function headActions(t, x, view, { signal, findingsOpen }) {
  const r = x.requirements;
  const actions = [
    listButton(t, "list-new", r.create, (cx) => view.create(cx), {
      primary: true,
      hint: r.createHint,
    }),
  ];
  if (signal.level !== "none")
    actions.push(
      listButton(
        t,
        "list-findings",
        r.signal[signal.level](signal.count),
        (cx) => view.change({ kind: "findings" }, cx),
        { selected: findingsOpen },
      ),
    );
  return actions;
}

function listRows(t, x, view, list, filtered) {
  const active = list.rows.find(({ id }) => id === view.active) ?? list.rows[0];
  return v_flex()
    .id("list-entries")
    .w_full()
    .min_w(frame.flexible)
    .max_h(frame.list)
    .overflow_y_scrollbar()
    .track_scroll(view.scroll)
    .track_focus(view.tree)
    .tab_index(0)
    .tooltip(x.requirements.row.treeLabel)
    .focus((style) => style.border_1().border_color(t.accent))
    .children(
      list.rows.map((row) =>
        entry(t, x, view, row, active.id === row.id, filtered),
      ),
    );
}

function entry(t, x, view, row, selected, filtered) {
  const isTree = "type" in row;
  const depth = isTree ? Math.min(row.depth, MAX_INDENT_DEPTH) : 0;
  const block = v_flex()
    .id(`list-entry-${row.id}`)
    .w_full()
    .min_w(frame.flexible)
    .gap(space.xs)
    .rounded(radius.md)
    .pl(space.sm + depth * space.md)
    .pr(space.sm)
    .py(space.xs)
    .when(selected, (el) => el.bg(t.selected));
  const label = div()
    .id(`list-select-${row.id}`)
    .w_full()
    .min_w(frame.flexible)
    .truncate()
    .cursor_default()
    .when(selected, (el) => el.font_semibold())
    .on_click((_event, cx) => {
      view.select(row.id, cx);
      cx.notify();
    })
    .child(row.title);
  block.child(label).child(quiet(t, rowFacts(row, x)));
  if (selected)
    block
      .child(quiet(t, row.id))
      .child(controls(rowActions(t, x, view, row, filtered)));
  return block;
}

function rowFacts(row, x) {
  const r = x.requirements.row;
  const state =
    "state" in row ? r.state[row.state] : r.state[row.done ? "done" : "todo"];
  const parts = [
    x.kinds[row.type ?? row.kind],
    row.next ? r.next(state) : state,
  ];
  if (row.progress) {
    const { kind, done, total } = row.progress;
    parts.push(r.progress[kind](done, total));
  }
  if (row.mark !== null) parts.push(markLabel(row.mark, x));
  return parts.filter((part) => part !== "").join(" · ");
}

function rowActions(t, x, view, row, filtered) {
  const r = x.requirements;
  const id = row.id;
  const actions = [];
  if (!filtered && typeof row.expanded === "boolean") {
    actions.push(
      listButton(
        t,
        `list-fold-${id}`,
        row.expanded ? r.row.collapse : r.row.expand,
        (cx) => view.change({ kind: "expand", id, open: !row.expanded }, cx),
      ),
    );
  }
  if (row.finished) actions.push(finished(t, x, view, row.finished, id));
  actions.push(
    listButton(
      t,
      `list-open-${id}`,
      r.native.open,
      (cx) => view.act("open", id, requirementRequests.open, { id }, cx),
      { disabled: view.action !== null },
    ),
  );
  if (row.startable)
    actions.push(
      listButton(t, `list-start-${id}`, x.start.open, (cx) =>
        view.start(row, cx),
      ),
    );
  if (row.finishable)
    actions.push(
      listButton(
        t,
        `list-done-${id}`,
        r.markDone,
        (cx) => view.act("done", id, requirementRequests.todoDone, { id }, cx),
        { disabled: view.action !== null, hint: r.markDoneHint },
      ),
    );
  actions.push(
    listButton(t, `list-move-${id}`, r.move, (cx) => view.move(id, cx), {
      hint: r.moveHint,
    }),
    listButton(t, `list-remove-${id}`, r.remove, (cx) => view.remove(row, cx), {
      hint: r.removeHint,
    }),
  );
  return actions;
}

function finished(t, x, view, { count, shown }, key) {
  const r = x.requirements.row;
  const event = key === null ? { kind: "showDone" } : { kind: "finished", key };
  const hint = shown ? r.hideFinished(count) : r.showFinished(count);
  return listButton(
    t,
    `list-finished-${key ?? "todos"}`,
    r.finishedEntries(count),
    (cx) => view.change(event, cx),
    { hint, selected: shown },
  );
}

function failure(t, title, cause) {
  return v_flex()
    .gap(space.xs)
    .child(div().text_color(t.blocked).child(title))
    .child(quiet(t, cause));
}

function findings(t, x, view, details) {
  const r = x.requirements;
  if (details.kind === "error")
    return failure(t, r.detailsFailed, details.cause);
  if (details.kind === "no-workspace")
    return failure(t, r.detailsFailed, workspaceCause(details.problem, x));
  const { check, uncommitted, workDir } = details;
  const box = v_flex()
    .gap(space.sm)
    .p(space.sm)
    .bg(t.surface)
    .rounded(radius.md);
  if (check.kind === "error")
    box.child(failure(t, r.check.failed, check.cause));
  else if (check.findings.length > 0)
    box.child(renderFindings(t, x, view, check.findings));
  if (uncommitted.kind === "error")
    box.child(failure(t, r.uncommitted.failed, uncommitted.cause));
  else if (workDir !== null && uncommitted.count > 0) {
    box
      .child(quiet(t, r.uncommitted.title(uncommitted.count, workDir)))
      .child(
        controls([
          listButton(
            t,
            "list-source-control",
            r.uncommitted.show,
            (cx) =>
              view.act(
                "sourceControl",
                "",
                requirementRequests.sourceControl,
                {},
                cx,
              ),
            { disabled: view.action !== null },
          ),
        ]),
      );
  }
  return box;
}

function renderFindings(t, x, view, findings) {
  const r = x.requirements.check;
  const errors = findings.filter(({ severity }) => severity === "error").length;
  return v_flex()
    .gap(space.xs)
    .child(r.title(errors, findings.length - errors))
    .children(
      findings.map((item, index) => {
        const { id, rule, severity } = item;
        const text = `${r.severity[severity]} ${id}: ${r.findings[rule](item)}`;
        return listButton(
          t,
          `list-finding-${index}`,
          text,
          (cx) => view.act("open", id, requirementRequests.open, { id }, cx),
          { disabled: view.action !== null },
        );
      }),
    );
}
