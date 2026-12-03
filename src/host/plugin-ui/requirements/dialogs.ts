// The dialogs of the Requirements page: "Capture new", "Create todo", "Move" and "Delete".
import {
  type CaptureKind,
  captureKinds,
} from "../../plugin-worker.contract/index.ts";
import { button, el } from "../element.ts";
import { texts } from "../frame.ts";
import {
  type Goes,
  moveTarget,
  type TodoInput,
  todoInput,
  trimmedText,
} from "./forms.ts";

/** Sends what a form holds; resolves null once it worked, else why not, in words to show. */
type Send = () => Promise<string | null>;

type FormSpec = {
  /** The id of the title, which labels the dialog. */
  id: string;
  title: string;
  cancel: string;
  /** Above the cause of a refusal. */
  failed: string;
  /** The line under the title. */
  description: HTMLElement;
  fields: HTMLElement[];
  /** What gets the focus on open; null for "Cancel", for a dialog without input. */
  focus: HTMLInputElement | null;
  /**
   * The buttons that send, each with its request for what is typed, null while it is not
   * sendable. Enter sends the first.
   */
  sends: { label: string; send: () => Send | null }[];
  /** The first button warns: it deletes. */
  danger?: true;
  /** A button at the start of the foot that leads away from the form. */
  aside?: HTMLButtonElement;
  /** Runs once a request worked and the form closed. */
  after: () => void;
};

/**
 * A form as a modal `<dialog>` beside the page, so a redraw of the page keeps what is typed. A
 * refusal stays in the form word for word; success closes it.
 */
function formDialog(spec: FormSpec): HTMLDialogElement {
  const opener =
    document.activeElement instanceof HTMLElement
      ? document.activeElement.dataset.focus
      : undefined;
  const error = el("div", "r-error");
  error.hidden = true;
  error.setAttribute("role", "alert");
  const cancel = button("r-btn ghost", () => dialog.close(), spec.cancel);
  const [first, ...more] = spec.sends;
  if (first === undefined)
    throw new Error(
      `The dialog ${spec.id} has nothing to send; report this bug.`,
    );
  const sends = [first, ...more].map((entry, index) => {
    const node = el(
      "button",
      index > 0 ? "r-btn" : spec.danger ? "r-btn danger" : "r-btn primary",
      entry.label,
    );
    node.type = index === 0 ? "submit" : "button";
    return { ...entry, node };
  });
  /** The button whose request is out, null while none is. */
  let busy: HTMLButtonElement | null = null;
  const sync = () => {
    for (const { node, label, send } of sends) {
      node.disabled = busy !== null || send() === null;
      node.replaceChildren(
        ...(busy === node ? [el("span", "r-spin"), label] : [label]),
      );
      node.setAttribute("aria-busy", String(busy === node));
    }
    cancel.disabled = busy !== null;
    if (spec.aside !== undefined) spec.aside.disabled = busy !== null;
  };
  const run = async (node: HTMLButtonElement, send: Send | null) => {
    if (send === null || busy !== null) return;
    busy = node;
    error.hidden = true;
    sync();
    const cause = await send();
    busy = null;
    sync();
    if (cause === null) {
      dialog.close();
      spec.after();
      return;
    }
    error.replaceChildren(el("strong", "", spec.failed), cause);
    error.hidden = false;
  };
  for (const { node, send } of sends.slice(1))
    node.addEventListener("click", () => void run(node, send()));
  const title = el("h2", "", spec.title);
  title.id = spec.id;
  const form = el(
    "form",
    "",
    el("div", "r-dialog-head", title, spec.description),
    el("div", "r-dialog-body", ...spec.fields, error),
    el(
      "div",
      "r-dialog-foot",
      ...(spec.aside === undefined ? [] : [spec.aside, el("span", "r-grow")]),
      cancel,
      ...sends.map((entry) => entry.node),
    ),
  );
  const dialog = el("dialog", "r-dialog", form);
  dialog.setAttribute("aria-labelledby", title.id);
  form.addEventListener("input", sync);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const [submit] = sends;
    if (submit !== undefined) void run(submit.node, submit.send());
  });
  // Escape would drop the form while the request still writes; it waits for the answer.
  dialog.addEventListener("cancel", (event) => {
    if (busy !== null) event.preventDefault();
  });
  dialog.addEventListener("close", () => {
    dialog.remove();
    // The browser gives the focus back to the opener, unless a redraw has replaced it.
    if (opener === undefined || document.activeElement !== document.body)
      return;
    document
      .querySelector<HTMLElement>(
        `.r-page [data-focus="${CSS.escape(opener)}"]`,
      )
      ?.focus();
  });
  sync();
  document.body.append(dialog);
  dialog.showModal();
  (spec.focus ?? cancel).focus();
  return dialog;
}

function field(label: string, control: HTMLElement, hint?: string) {
  return el(
    "label",
    "r-field",
    label,
    control,
    ...(hint === undefined ? [] : [el("span", "r-hint", hint)]),
  );
}

function input(type: string, placeholder = ""): HTMLInputElement {
  const node = el("input", "r-input");
  node.type = type;
  node.placeholder = placeholder;
  return node;
}

/**
 * "New": one line and "Idea" (Enter), "Bug" and "Debt", each starting an agent session, and
 * "Create todo …", which closes this dialog and opens that form.
 */
export function captureDialog(
  launch: (capture: CaptureKind, text: string) => Promise<string | null>,
  addTodo: () => void,
): void {
  const t = texts.requirements.capture;
  const line = input("text", t.placeholder);
  const todo = button(
    "r-btn ghost",
    () => {
      dialog.close();
      addTodo();
    },
    t.todo,
  );
  const dialog = formDialog({
    id: "r-capture-title",
    title: t.title,
    cancel: t.cancel,
    failed: t.failed,
    description: el("span", "r-hint", t.description),
    fields: [field(t.label, line)],
    focus: line,
    sends: captureKinds.map((kind) => ({
      label: t.kinds[kind],
      send: () => {
        const text = trimmedText(line.value);
        return text === null ? null : () => launch(kind, text);
      },
    })),
    aside: todo,
    after: () => {},
  });
}

export function todoDialog(
  create: (todo: TodoInput) => Promise<string | null>,
  after: () => void,
): void {
  const t = texts.requirements.todoForm;
  const work = input("text", t.workPlaceholder);
  const due = input("date");
  const when = input("text", t.whenPlaceholder);
  const measures = el("textarea", "r-input");
  measures.rows = 3;
  formDialog({
    id: "r-todo-title",
    title: t.title,
    cancel: t.cancel,
    failed: t.failed,
    description: el("span", "r-hint", t.description),
    fields: [
      field(t.work, work),
      el(
        "div",
        "r-form2",
        field(t.due, due, t.dueHint),
        field(t.when, when, t.whenHint),
      ),
      field(t.measures, measures, t.measuresHint),
    ],
    focus: work,
    sends: [
      {
        label: t.submit,
        send: () => {
          const todo = todoInput({
            work: work.value,
            measures: measures.value,
            due: due.value,
            when: when.value,
          });
          return todo === null ? null : () => create(todo);
        },
      },
    ],
    after,
  });
}

/** "Move" of the entry `from`, the new id prefilled with the old. */
export function moveDialog(
  from: string,
  move: (to: string) => Promise<string | null>,
  after: () => void,
): void {
  const t = texts.requirements.moveForm;
  const to = input("text");
  to.value = from;
  to.classList.add("r-mono");
  to.spellcheck = false;
  formDialog({
    id: "r-move-title",
    title: t.title,
    cancel: t.cancel,
    failed: t.failed,
    description: el("span", "r-id", from),
    fields: [field(t.newId, to, t.newIdHint)],
    focus: to,
    sends: [
      {
        label: t.submit,
        send: () => {
          const target = moveTarget(from, to.value);
          return target === null ? null : () => move(target);
        },
      },
    ],
    after,
  });
}

/**
 * "Delete" of an entry: names it and everything below it before anything goes. A refusal, such as
 * a `blocked_by` that points at it, stays in the dialog word for word.
 */
export function removeDialog(
  goes: Goes[],
  remove: Send,
  after: () => void,
): void {
  const t = texts.requirements.removeForm;
  const [entry] = goes;
  if (entry === undefined)
    throw new Error("The dialog Delete names no entry; report this bug.");
  const files = goes.map((row) => {
    const node = el(
      "div",
      "r-file",
      el("span", "r-tag", texts.kinds[row.type]),
      el("span", "r-file-title", row.title),
      el("span", "r-id", row.id),
    );
    node.style.paddingLeft = `${10 + row.depth * 20}px`;
    return node;
  });
  formDialog({
    id: "r-remove-title",
    title: t.title,
    cancel: t.cancel,
    failed: t.failed,
    description: el("span", "r-id", entry.id),
    fields: [
      el(
        "div",
        "r-goes",
        el("span", "r-hint", t.goes(goes.length)),
        el("div", "r-files", ...files),
      ),
      el(
        "span",
        "r-hint",
        entry.type === "debt" ? `${t.debtHint} ${t.hint}` : t.hint,
      ),
    ],
    focus: null,
    danger: true,
    sends: [{ label: t.submit, send: () => remove }],
    after,
  });
}
