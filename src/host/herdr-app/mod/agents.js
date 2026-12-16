import { CoachEntryState } from "./bridge/agents.js";
import { agentPopup, control, hint, space } from "./ui.js";
import { KeyCursor } from "./views/form-keys.js";
import { OperatorLaunches } from "./views/operator.js";
import { operatorFeedback } from "./views/settings.js";

export class AgentsMenu {
  constructor(pane, focus) {
    this.pane = pane;
    this.focus = focus;
    this.cursor = new KeyCursor();
    this.open = false;
    this.pointerOnTrigger = false;
    this.operator = new OperatorLaunches(pane.facade);
    this.coach = new CoachEntryState(pane.facade, pane.text);
  }

  toggle(cx) {
    this.focus();
    this.open = !this.open;
    if (!this.open) return;
    this.cursor.point("agent-operator");
    this.refresh(cx);
  }

  refresh(cx) {
    const reading = this.coach.refresh();
    cx.spawn(async (next) => {
      await reading;
      next.notify();
    });
  }

  key(event, cx) {
    if (event.keystroke === "alt-a") this.toggle(cx);
    else if (!this.open) return false;
    else if (event.key === "escape" || event.key === "tab") this.open = false;
    else if (event.key === "home") this.cursor.point("agent-operator");
    else if (event.key === "end") this.cursor.point("agent-coach");
    else this.cursor.key(event, cx, this.focus);
    return true;
  }

  choose(action, cx) {
    if (action === null || !this.open) return;
    this.open = false;
    this.focus();
    if (action === "companion") return this.pane.show("companion", cx);
    if (action === "coach") {
      if (!this.operator.starting) this.operator.state = { kind: "idle" };
      const launch = this.coach.launch();
      cx.spawn(async (next) => {
        await launch;
        if (this.open) this.refresh(next);
        next.notify();
      });
    } else {
      if (!this.coach.starting) this.coach.feedback = null;
      this.operator.launch(action, this.pane.text, cx);
    }
  }

  render(t) {
    const x = this.pane.text;
    const trigger = control(t, {
      id: "page-agents",
      label: x.shell.agents,
      hint: `${x.shell.agents} (Alt+A)`,
      run: (cx) => this.toggle(cx),
      variant: "ghost",
      compact: true,
      selected: this.open,
    });
    this.cursor.begin();
    const entry = (id, label, description, action, detail) => {
      const run = (cx) => this.choose(action, cx);
      const selected = this.cursor.place({ id, kind: "action", run });
      return {
        id,
        label,
        description,
        detail,
        selected,
        disabled: action === null,
        run,
      };
    };
    const coach = this.coach.entry;
    return agentPopup(
      t,
      trigger,
      this.open
        ? [
            entry(
              "agent-operator",
              x.shell.operator,
              x.shell.operatorHint,
              this.operator.starting ? null : "operator",
            ),
            entry(
              "agent-companion",
              x.companion.title,
              x.companion.hint,
              "companion",
            ),
            entry(
              "agent-coach",
              x.evolution.coach,
              x.evolution.hint,
              coach.action === "setup" && this.operator.starting
                ? null
                : coach.action,
              coach.detail,
            ),
          ]
        : null,
      {
        hoverTrigger: (hovered) => {
          this.pointerOnTrigger = hovered;
        },
        // The press on the trigger closes the menu with its own click. Closing here too would let
        // that click open it again.
        pressOutside: () => {
          if (!this.pointerOnTrigger) this.open = false;
        },
      },
    );
  }

  feedback(t) {
    const notes = [];
    if (this.operator.state.kind !== "idle")
      notes.push(
        operatorFeedback(t, this.pane.text, this.operator.state).px(space.sm),
      );
    if (this.coach.feedback !== null)
      notes.push(hint(t, this.coach.feedback).px(space.sm));
    return notes;
  }
}
