import type { Story } from "../work.contract/story.ts";

export type Pipeline = { advance(story: Story): void };
