export type Appearance = {
  theme: "system" | "light" | "dark";
  language: "browser" | "de" | "en";
};

export function appearanceOf(value: unknown): Appearance {
  if (
    typeof value === "object" &&
    value !== null &&
    "theme" in value &&
    "language" in value
  ) {
    const { theme, language } = value;
    if (
      (theme === "system" || theme === "light" || theme === "dark") &&
      (language === "browser" || language === "de" || language === "en")
    )
      return { theme, language };
  }
  throw new Error(
    "Invalid browser appearance. Choose system, light or dark and browser, de or en.",
  );
}
