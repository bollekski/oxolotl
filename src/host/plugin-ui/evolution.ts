import {
  type CoachLaunch,
  type EvolutionAnswer,
  type ProjectRequest,
  projectSettingsRequests,
} from "../ui-facade.contract/index.ts";
import { messageOf, texts, transport } from "./frame.ts";
import { settingFaultText } from "./setting-fault.ts";
import { workspaceMessage } from "./workspace-message.ts";

type Status = Extract<EvolutionAnswer, { kind: "evolution" }>;

function problem(answer: Exclude<EvolutionAnswer, Status>): string {
  if (answer.kind === "error") return `${answer.cause} ${texts.evolution.next}`;
  const { cause, next } = workspaceMessage(answer.problem);
  return `${cause} ${next}`;
}

export async function readEvolution(
  project: ProjectRequest,
): Promise<Status | string> {
  try {
    const answer = (await transport.request(
      projectSettingsRequests.evolution,
      project,
    )) as EvolutionAnswer;
    return answer.kind === "evolution" ? answer : problem(answer);
  } catch (error) {
    return `${messageOf(error)} ${texts.evolution.next}`;
  }
}

export function evolutionSummary({ trigger, autonomy }: Status): string {
  const t = texts.evolution;
  const when =
    trigger.kind === "threshold" ? t.threshold(trigger.items) : t[trigger.kind];
  return `${when} · ${t.autonomy(autonomy)}`;
}

export async function launchCoach(
  project: ProjectRequest,
): Promise<string | null> {
  try {
    const answer = (await transport.request(
      projectSettingsRequests.coach,
      project,
      { timeoutMs: 120_000 },
    )) as CoachLaunch;
    if (answer.kind === "launched") return null;
    return answer.kind === "setting"
      ? settingFaultText(answer.fault, texts)
      : problem(answer);
  } catch (error) {
    return `${messageOf(error)} ${texts.evolution.next}`;
  }
}
