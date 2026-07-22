import { EyeOff } from "lucide-react";

// Shared by (auth)/complete-profile and (app)/dashboard/profile — same
// options, same reasoning either place. lucide-react has no Mars/Venus/
// gender-symbol glyphs (checked — this version doesn't ship any), so male/
// female/other use the actual astrological gender symbols as plain text
// instead of a mismatched stand-in icon; they inherit the pill's own text
// color automatically, same as an SVG icon would via currentColor. "Prefer
// not to say" isn't a gender symbol to begin with, so it gets an actual
// icon (EyeOff, for "kept private") rather than a symbol of its own.
export const GENDERS = [
  { value: "male", label: "Male", symbol: "♂" },
  { value: "female", label: "Female", symbol: "♀" },
  { value: "other", label: "Other", symbol: "⚧" },
  { value: "prefer_not_to_say", label: "Prefer not to say", icon: EyeOff },
];
