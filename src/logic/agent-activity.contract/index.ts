// Which tool an agent called, as oxolotl's own hooks report it from inside the agent, whichever
// runner started it: the source of the map's focus badges (ADR-0014). A terminal is named as the
// runner names the session the agent runs in.

/** A tool call of the agent in `terminal` ended with this input, whose shape is the agent's own. */
export type ToolCall = { terminal: string; input: unknown };

/** Who follows the activity: hears each reported call, and each report it cannot read. */
export type ActivityFollower = {
  heard(call: ToolCall): void;
  failed(error: AgentActivityError): void;
};

export interface AgentActivity {
  /**
   * Hands a finished tool call to everyone who follows now and keeps nothing of it, as its input
   * may hold secrets; throws AgentActivityError when it cannot.
   */
  report(call: ToolCall): Promise<void>;
  /**
   * Hears every call reported from now on, until the returned function ends the follow; calls
   * reported before it began are not heard. Throws AgentActivityError when it cannot follow.
   */
  follow(follower: ActivityFollower): Promise<() => void>;
}

/** Base error of the agent activity: a call could not be reported or read; `message` says why. */
export class AgentActivityError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AgentActivityError";
  }
}
