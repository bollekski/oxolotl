// Types of form-keys.js for the tests; the app loads the JavaScript only.

type Option = { value: string; label: string };

export type Control =
  | { id: string; kind: "action"; run(cx: unknown): void }
  | {
      id: string;
      kind: "choice";
      options: Option[];
      value: string;
      pick(value: string, cx: unknown): void;
    }
  | { id: string; kind: "text"; focus(): void }
  | {
      id: string;
      kind: "combo";
      options: Option[];
      value: string;
      pick(value: string, cx: unknown): void;
      focus(): void;
    };

export class KeyCursor {
  at: string | null;
  editing: boolean;
  begin(): void;
  place(control: Control): boolean;
  opened(id: string): boolean;
  optionAt(id: string): number;
  point(id: string): void;
  toggle(choice: Extract<Control, { kind: "choice" | "combo" }>): void;
  edit(id: string, editing: boolean): void;
  key(
    event: { key: string; keystroke: string },
    cx: unknown,
    leave: () => void,
  ): boolean;
}
