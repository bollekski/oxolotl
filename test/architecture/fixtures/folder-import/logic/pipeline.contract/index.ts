// @ts-expect-error: NodeNext resolution needs index.ts; the fixture shows the folder import.
import type { Story } from "../work.contract";

export type Pipeline = { advance(story: Story): void };
