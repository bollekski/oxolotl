import { v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  markLabel,
  ROOT_KEY,
  requirementRequests,
  workspaceCause,
} from "../bridge/list.js";
import {
  action,
  actions,
  chip,
  control,
  foldLane,
  frame,
  gap,
  hint,
  line,
  lineTitle,
  loadingNote,
  mark,
  namedIcon,
  quietAction,
  radius,
  region,
  segments,
  space,
  textField,
  toolbar,
} from "../ui.js";

/** The deepest tree level that still indents a row; deeper rows line up with it. */
const MAX_INDENT_DEPTH = 4;

/** The Lucide glyph of each type of the tree (src/host/plugin-ui/requirements/icons.ts). */
const typeGlyph = {
  epic: "layers",
  feature: "flag",
  story: "bookmark",
  bug: "bug",
};

/** The Lucide glyph of each row state (the HTML view's `.r-sign.s-*`). */
const stateGlyph = {
  todo: "circle",
  doing: "contrast",
  done: "circle-check",
  blocked: "circle-dashed",
  raw: "diamond",
  wontfix: "circle",
};

export function renderList(t, x, view, model) {
  const r = x.requirements;
  const { list, filtered } = model;
  const page = v_flex()
    .flex_1()
    .w_full()
    .min_w(frame.flexible)
    .min_h(frame.flexible)
    .gap(space.md)
    .child(head(t, x, view, model));
  if (model.findingsOpen) page.child(findings(t, x, view, model.details));
  if (model.failure !== null) {
    const { act, cause, subject } = model.failure;
    const title =
      act === "sourceControl" ? r.failed.sourceControl : r.failed[act](subject);
    page.child(failure(t, title, cause));
  }
  if (view.action !== null) page.child(loadingNote(t, r.native.pending));
  const rows =
    list.rows.length === 0
      ? [
          div()
            .p(space.xl)
            .text_color(t.muted)
            .child(
              filtered && list.tab === "tree" ? r.noMatch : r.empty[list.tab],
            ),
        ]
      : listRows(t, x, view, list, filtered);
  const finishedRoot =
    list.tab === "tree" && list.rootFinished !== null
      ? finished(t, x, view, list.rootFinished, ROOT_KEY)
      : list.tab === "todos" && list.finished !== null
        ? finished(t, x, view, list.finished, null)
        : null;
  return page.child(
    region(t)
      .id("list-entries")
      .flex_1()
      .min_h(frame.flexible)
      .overflow_y_scrollbar()
      .track_scroll(view.scroll)
      .track_focus(view.tree)
      .tab_index(0)
      .focus((style) => style.border_color(t.accent))
      .py(space.xs)
      .children(rows)
      .when(finishedRoot !== null, (el) =>
        el.child(div().px(space.md).py(space.sm).child(finishedRoot)),
      ),
  );
}

/** The toolbar: tabs, search and chips of the tree, then the findings signal and New. */
function head(
  t,
  x,
  view,
  { list, tabs, chips, chip: pressed, signal, findingsOpen },
) {
  const r = x.requirements;
  const tree = list.tab === "tree";
  return toolbar(
    segments(
      t,
      tabs.map(({ key, open }) => ({
        id: `list-tab-${key}`,
        label: r.tabs[key],
        count: open,
        selected: list.tab === key,
        run: (cx) => view.change({ kind: "tab", tab: key }, cx),
      })),
    ),
    tree
      ? textField(t, view.search)
          .id("list-search")
          .w(frame.search)
          .h(frame.compact + space.xs)
          .tab_stop(true)
          .tooltip(r.searchLabel)
      : null,
    ...(tree
      ? chips.map(({ key, count }) =>
          chip(t, {
            id: `list-chip-${key}`,
            label: r.chips[key],
            count,
            selected: pressed === key,
            hint: r.chipHint,
            run: (cx) => view.change({ kind: "chip", chip: key }, cx),
          }),
        )
      : []),
    gap(),
    signal.level === "none"
      ? null
      : control(t, {
          id: "list-findings",
          label: String(signal.count),
          hint: r.signal[signal.level](signal.count),
          glyph: "triangle-alert",
          variant: "ghost",
          compact: true,
          selected: findingsOpen,
          run: (cx) => view.change({ kind: "findings" }, cx),
        }).when(signal.level === "error", (el) => el.text_color(t.blocked)),
    control(t, {
      id: "list-new",
      label: r.create,
      hint: r.createHint,
      variant: "primary",
      compact: true,
      run: (cx) => view.create(cx),
    }),
  );
}

function listRows(t, x, view, list, filtered) {
  const active = list.rows.find(({ id }) => id === view.active) ?? list.rows[0];
  return list.rows.map((row) =>
    ("type" in row
      ? treeLine(t, x, view, row, active.id === row.id, filtered)
      : flatLine(t, x, view, row, active.id === row.id)
    ).on_hover((hovered, cx) => view.hover(row.id, hovered, cx)),
  );
}

/**
 * Whether a line shows its id, progress and buttons in place of its mark, as the HTML view's
 * `.r-row:is(:hover,:focus-within)`: while the pointer or the keyboard (the selected line) is on it.
 */
const isOpen = (view, id, selected) => selected || view.hovered === id;

function treeLine(t, x, view, row, selected, filtered) {
  const words = x.requirements.row;
  const state = words.state[row.state];
  const ended = row.state === "done" || row.state === "wontfix";
  const fold =
    row.expanded === null
      ? null
      : {
          open: row.expanded,
          hint: row.expanded ? words.collapse : words.expand,
          run: filtered
            ? null
            : (cx) =>
                view.change(
                  { kind: "expand", id: row.id, open: !row.expanded },
                  cx,
                ),
        };
  return line(t, `list-entry-${row.id}`, {
    depth: Math.min(row.depth, MAX_INDENT_DEPTH),
    selected,
    select: (cx) => view.select(row.id, cx),
    lead: [
      foldLane(t, `list-fold-${row.id}`, fold),
      namedIcon(
        `list-type-${row.id}`,
        typeGlyph[row.type],
        row.type === "bug" ? t.blocked : t.muted,
        x.kinds[row.type],
      ),
      namedIcon(
        `list-state-${row.id}`,
        row.next ? "circle-filled" : stateGlyph[row.state],
        row.next ? t.accent : ended ? t.dim : t.muted,
        row.next ? words.next(state) : state,
      ),
    ],
    title: lineTitle(t, row.title, { strong: row.depth === 0, quiet: ended }),
    after:
      row.finished === null || filtered
        ? []
        : [finished(t, x, view, row.finished, row.id)],
    trailing: isOpen(view, row.id, selected)
      ? [
          ...facts(t, row.id, row.progress, words),
          ...rowActions(t, x, view, row),
        ]
      : markOf(t, x, row.mark),
  });
}

function flatLine(t, x, view, row, selected) {
  const words = x.requirements.row;
  const state = row.done ? "done" : "todo";
  return line(t, `list-entry-${row.id}`, {
    depth: 0,
    selected,
    select: (cx) => view.select(row.id, cx),
    lead: [
      foldLane(t, `list-fold-${row.id}`, null),
      namedIcon(
        `list-state-${row.id}`,
        stateGlyph[state],
        row.done ? t.dim : t.muted,
        words.state[state],
      ),
    ],
    title: lineTitle(t, row.title, { strong: false, quiet: row.done }),
    after: [],
    trailing: isOpen(view, row.id, selected)
      ? [...facts(t, row.id, null, words), ...rowActions(t, x, view, row)]
      : markOf(t, x, row.mark),
  });
}

/** The id and progress an open line shows at its trailing edge. */
function facts(t, id, progress, words) {
  const parts = [mark(t, id)];
  if (progress !== null) {
    const { kind, done, total } = progress;
    parts.push(
      div()
        .id(`list-progress-${id}`)
        .tooltip(words.progress[kind](done, total))
        .child(mark(t, `${done}/${total}`)),
    );
  }
  return parts;
}

/** The mark of a line that is not selected, in the tone of the HTML view's `.r-mark`. */
function markOf(t, x, rowMark) {
  if (rowMark === null) return [];
  const text = markLabel(rowMark, x);
  if (text === "") return [];
  const tone =
    rowMark.mark === "unmet" || rowMark.mark === "bug"
      ? t.blocked
      : rowMark.mark === "review" || rowMark.mark === "due"
        ? t.accent
        : null;
  return [mark(t, text, tone)];
}

function rowActions(t, x, view, row) {
  const r = x.requirements;
  const id = row.id;
  const busy = view.action !== null;
  const actions = [
    quietAction(t, {
      id: `list-open-${id}`,
      label: r.native.open,
      disabled: busy,
      run: (cx) => view.act("open", id, requirementRequests.open, { id }, cx),
    }),
  ];
  if (row.startable)
    actions.push(
      quietAction(t, {
        id: `list-start-${id}`,
        label: x.start.open,
        hint: x.start.openHint,
        run: (cx) => view.start(row, cx),
      }),
    );
  if (row.finishable)
    actions.push(
      quietAction(t, {
        id: `list-done-${id}`,
        label: r.markDone,
        hint: r.markDoneHint,
        disabled: busy,
        run: (cx) =>
          view.act("done", id, requirementRequests.todoDone, { id }, cx),
      }),
    );
  actions.push(
    quietAction(t, {
      id: `list-move-${id}`,
      label: r.move,
      hint: r.moveHint,
      run: (cx) => view.move(id, cx),
    }),
    quietAction(t, {
      id: `list-remove-${id}`,
      label: r.remove,
      hint: r.removeHint,
      run: (cx) => view.remove(row, cx),
    }),
  );
  return actions;
}

/** "✓ n" of finished entries: shows or hides them. */
function finished(t, x, view, { count, shown }, key) {
  const r = x.requirements.row;
  const event = key === null ? { kind: "showDone" } : { kind: "finished", key };
  return control(t, {
    id: `list-finished-${key ?? "todos"}`,
    label: String(count),
    hint: shown ? r.hideFinished(count) : r.showFinished(count),
    glyph: "check",
    variant: "ghost",
    compact: true,
    selected: shown,
    run: (cx) => view.change(event, cx),
  }).text_color(t.muted);
}

function failure(t, title, cause) {
  return v_flex()
    .gap(space.xs)
    .child(div().text_color(t.blocked).child(title))
    .child(hint(t, cause));
}

function findings(t, x, view, details) {
  const r = x.requirements;
  if (details.kind === "error")
    return failure(t, r.detailsFailed, details.cause);
  if (details.kind === "no-workspace")
    return failure(t, r.detailsFailed, workspaceCause(details.problem, x));
  const { check, uncommitted, workDir } = details;
  const box = region(t).gap(space.sm).p(space.md).rounded(radius.lg);
  if (check.kind === "error")
    box.child(failure(t, r.check.failed, check.cause));
  else if (check.findings.length > 0)
    box.child(renderFindings(t, x, view, check.findings));
  if (uncommitted.kind === "error")
    box.child(failure(t, r.uncommitted.failed, uncommitted.cause));
  else if (workDir !== null && uncommitted.count > 0) {
    box
      .child(hint(t, r.uncommitted.title(uncommitted.count, workDir)))
      .child(
        actions(
          ...[
            action(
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
          ],
        ),
      );
  }
  return box;
}

function renderFindings(t, x, view, findings) {
  const r = x.requirements.check;
  const errors = findings.filter(({ severity }) => severity === "error").length;
  return v_flex()
    .gap(space.xs)
    .child(
      div()
        .font_semibold()
        .child(r.title(errors, findings.length - errors)),
    )
    .children(
      findings.map((item, index) => {
        const { id, rule, severity } = item;
        const text = `${r.severity[severity]} ${id}: ${r.findings[rule](item)}`;
        return quietAction(t, {
          id: `list-finding-${index}`,
          label: text,
          disabled: view.action !== null,
          run: (cx) =>
            view.act("open", id, requirementRequests.open, { id }, cx),
        }).justify_start();
      }),
    );
}
