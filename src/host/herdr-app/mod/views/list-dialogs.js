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
import { frame, loadingNote, radius, space, textField, type } from "../ui.js";
import { controls, listButton, quiet } from "./list-controls.js";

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

export function renderForm(t, x, dialog, submit, close) {
  const { title, description, fields, actions, aside, busy, error } = dialog;
  return v_flex()
    .id("list-dialog")
    .w_full()
    .min_w(frame.flexible)
    .bg(t.surface)
    .border_1()
    .border_color(t.border)
    .rounded(radius.lg)
    .p(space.md)
    .gap(space.sm)
    .child(div().text_size(type.title).font_semibold().child(title))
    .child(quiet(t, description))
    .children(fields.map((entry) => renderField(t, entry)))
    .when(dialog.confirm === true, (el) =>
      el
        .children(dialog.entries.map((entry) => removalEntry(t, x, entry)))
        .child(quiet(t, dialog.hint)),
    )
    .when(error !== null, (el) =>
      el.child(
        v_flex()
          .gap(space.xs)
          .child(div().text_color(t.blocked).child(dialog.failed))
          .child(quiet(t, error)),
      ),
    )
    .when(busy, (el) => el.child(loadingNote(t, x.requirements.native.pending)))
    .child(
      controls([
        listButton(t, "list-dialog-cancel", dialog.cancel, close, {
          disabled: busy,
        }),
        ...actions.map(({ label, request }, index) =>
          listButton(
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
        ...(aside === undefined
          ? []
          : [
              listButton(t, "list-dialog-aside", aside.label, aside.press, {
                disabled: busy,
              }),
            ]),
      ]),
    );
}

function renderField(t, { label, state, hint, multiline }) {
  const input = multiline
    ? Textarea.new(state)
        .w_full()
        .h(frame.excerpt)
        .px(space.sm)
        .rounded(radius.md)
        .border_1()
        .border_color(t.border)
    : textField(t, state);
  return v_flex()
    .gap(space.xs)
    .child(label)
    .child(input.tab_stop(true))
    .when(hint !== undefined, (el) => el.child(quiet(t, hint)));
}

function removalEntry(t, x, entry) {
  return v_flex()
    .pl(Math.min(MAX_REMOVAL_DEPTH, entry.depth) * space.md)
    .child(`${x.kinds[entry.type]} · ${entry.title}`)
    .child(quiet(t, entry.id));
}
