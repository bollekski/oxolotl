// @ts-expect-error: the fixture has no package.json that maps #work.
import { story } from "#work";

const name = "./story.js";
export const load = () => import(name);
export { story };
