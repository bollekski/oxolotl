import { InputState, Textarea, TextareaState, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  captureKinds,
  goesWith,
  requestMove,
  requestTodo,
  requirementRequests,
  trimmedText,
} from "../bridge/list.js";
import {
  action,
  failureBox,
  frame,
  gap,
  hint,
  inset,
  line,
  lineTitle,
  loadingNote,
  mark,
  quietAction,
  radius,
  region,
  space,
  textField,
  toolbar,
  type,
} from "../ui.js";

/** The deepest level that still indents an entry of the removal list. */
const MAX_REMOVAL_DEPTH = 3;

const field = (label, state, hint) => ({ label, state, hint });

export function captureForm(x, openTodo) {
  const t = x.requirements.capture;
  const line = InputState.new({ placeholder: t.placeholder });
  return {
    title: t.title,
    description: t.description,
    cancel: t.cancel,
    failed: t.failed,
    fields: [field(t.label, line)],
    actions: captureKinds.map((capture) => ({
      label: t.kinds[capture],
      request: () => {
        const text = trimmedText(line.value());
        return text === null
          ? null
          : { name: requirementRequests.capture, input: { capture, text } };
      },
    })),
    aside: { label: t.todo, press: openTodo },
  };
}

export function todoForm(x) {
  const t = x.requirements.todoForm;
  const work = InputState.new({ placeholder: t.workPlaceholder });
  const due = InputState.new({ placeholder: x.requirements.native.dueFormat });
  const when = InputState.new({ placeholder: t.whenPlaceholder });
  const measures = TextareaState.new({ rows: 3 });
  return {
    title: t.title,
    description: t.description,
    cancel: t.cancel,
    failed: t.failed,
    fields: [
      field(t.work, work),
      field(t.due, due, t.dueHint),
      field(t.when, when, t.whenHint),
      { ...field(t.measures, measures, t.measuresHint), multiline: true },
    ],
    actions: [
      {
        label: t.submit,
        request: () =>
          requestTodo({
            work: work.value(),
            due: due.value(),
            when: when.value(),
            measures: measures.value(),
          }),
      },
    ],
  };
}

export function moveForm(x, id) {
  const t = x.requirements.moveForm;
  const to = InputState.new({ value: id });
  return {
    title: t.title,
    description: id,
    cancel: t.cancel,
    failed: t.failed,
    fields: [field(t.newId, to, t.newIdHint)],
    actions: [{ label: t.submit, request: () => requestMove(id, to.value()) }],
  };
}

export function removeForm(x, row, items) {
  const t = x.requirements.removeForm;
  const { id, title } = row;
  const type = row.type ?? row.kind;
  const entries = goesWith({ id, title, type }, items);
  return {
    title: t.title,
    description: t.goes(entries.length),
    cancel: t.cancel,
    failed: t.failed,
    entries,
    hint: type === "debt" ? `${t.debtHint} ${t.hint}` : t.hint,
    fields: [],
    confirm: true,
    actions: [
      {
        label: t.submit,
        request: () => ({ name: requirementRequests.remove, input: { id } }),
      },
    ],
  };
}

/** A form of the list as a decision area: its fields, what it removes, and one primary action. */
export function renderForm(t, x, dialog, submit, close) {
  const { title, description, fields, busy, error } = dialog;
  const box = region(t)
    .id("list-dialog")
    .child(
      inset(
        div().text_size(type.title).font_semibold().child(title),
        hint(t, description),
        ...fields.map((entry) => renderField(t, entry)),
      ),
    );
  if (dialog.confirm === true)
    box
      .child(
        // A line pads its lead by `space.xs`; this adds the rest to the inset's leading edge.
        v_flex()
          .pl(space.sm)
          .children(
            dialog.entries.map((entry, index) =>
              removalEntry(t, x, entry, index),
            ),
          ),
      )
      .child(inset(hint(t, dialog.hint)));
  if (error !== null) box.child(inset(failureBox(t, dialog.failed, error)));
  if (busy) box.child(inset(loadingNote(t, x.requirements.native.pending)));
  return box.child(inset(toolbar(...formActions(t, dialog, submit, close))));
}

/** The aside at the leading edge, then Cancel and the form's actions at the trailing edge. */
function formActions(t, dialog, submit, close) {
  const { busy, aside } = dialog;
  return [
    aside === undefined
      ? null
      : quietAction(t, {
          id: "list-dialog-aside",
          label: aside.label,
          run: aside.press,
          disabled: busy,
        }),
    gap(),
    action(t, "list-dialog-cancel", dialog.cancel, close, { disabled: busy }),
    ...dialog.actions.map(({ label, request }, index) =>
      action(
        t,
        `list-dialog-send-${index}`,
        label,
        (cx) => submit(request(), cx),
        {
          primary: index === 0 && !dialog.confirm,
          disabled: busy || request() === null,
        },
      ),
    ),
  ];
}

function renderField(t, { label, state, hint: note, multiline }) {
  const input = multiline
    ? Textarea.new(state)
        .w_full()
        .h(frame.excerpt)
        .px(space.sm)
        .rounded(radius.md)
        .border_1()
        .border_color(t.input)
        .bg(t.surface)
    : textField(t, state);
  return v_flex()
    .gap(space.xs)
    .child(hint(t, label))
    .child(input.tab_stop(true))
    .when(note !== undefined, (el) => el.child(hint(t, note)));
}

function removalEntry(t, x, entry, index) {
  return line(t, `list-dialog-entry-${index}`, {
    depth: Math.min(MAX_REMOVAL_DEPTH, entry.depth),
    selected: false,
    lead: [],
    title: lineTitle(t, entry.title, { strong: false, quiet: false }),
    after: [mark(t, x.kinds[entry.type])],
    trailing: [mark(t, entry.id)],
    select: null,
  });
}
