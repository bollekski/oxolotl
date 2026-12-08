import type {
  ActivityFollower,
  AgentActivity,
  ToolCall,
} from "../src/logic/agent-activity.contract/index.ts";

/** An agent activity in memory: `report` hands each call to every follower at once. */
export function fakeAgentActivity(): AgentActivity & {
  report(call: ToolCall): Promise<void>;
} {
  const followers = new Set<ActivityFollower>();
  return {
    async report(call) {
      for (const follower of followers) follower.heard(call);
    },
    async follow(follower) {
      followers.add(follower);
      return () => followers.delete(follower);
    },
  };
}

/** An agent activity no hook reports to. */
export const silentAgentActivity: AgentActivity = {
  report: async () => {
    throw new Error("the scenario reports no tool call");
  },
  follow: async () => () => {},
};
