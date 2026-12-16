// A fault of the plugin's settings, in words.
import type { SettingFault } from "../ui-facade.contract/index.ts";
import type { Texts } from "./texts/index.ts";

export function settingFaultText(fault: SettingFault, texts: Texts): string {
  const t = texts.requirements.settingFault;
  switch (fault.fault) {
    case "prompt-empty":
      return t.promptEmpty(fault.setting);
    case "prompt-without-text":
      return t.promptWithoutText(fault.setting);
    case "not-text":
      return t.notText(fault.setting);
    case "unknown-agent":
      return t.unknownAgent(fault.setting, fault.value, fault.known);
    case "effort-without-model":
      return t.effortWithoutModel(fault.effort, fault.model);
  }
}
