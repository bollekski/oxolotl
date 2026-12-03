import type { Story } from "../work.contract/index.ts";

export type Pipeline = { advance(story: Story): void };
