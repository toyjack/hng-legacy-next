import type { CSSProperties } from "react";
import type { BookType } from "@/lib/hng/types";

/** CSS custom property carrying a source type's colour, for borders and badges. */
export const typeColor = (type: BookType): CSSProperties => ({ "--c": `var(--type-${type})` }) as CSSProperties;

export function TypeTag({ type }: { type: BookType }) {
  return (
    <span className="type-tag" style={typeColor(type)}>
      {type}
    </span>
  );
}
