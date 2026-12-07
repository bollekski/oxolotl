import { element } from "./element.ts";

declare const EDITOR_AXOLOTL_URL: string;

/** The oxolotl logo as a decorative image; its control or text names it. */
export function logo(className: string): HTMLImageElement {
  const image = element("img", className);
  image.alt = "";
  image.src = EDITOR_AXOLOTL_URL;
  return image;
}
