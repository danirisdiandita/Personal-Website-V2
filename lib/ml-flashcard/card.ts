export type CardKind = "Concept" | "Multiple choice" | "Calculation" | "Code review" | "Coding" | "Open-ended";

/**
 * `question`, `options`, `answer`, `points` and `trap` take **bold**, `code` and $TeX$.
 * `formula` and the first item of each step are TeX on their own line.
 */
export interface CardText {
  readonly name: string;
  readonly kind: CardKind;
  readonly question: string;
  readonly code?: string;
  readonly tests?: string;
  readonly options?: readonly string[];
  readonly correct?: number;
  readonly answer: string;
  readonly points?: readonly string[];
  readonly formula?: readonly string[];
  readonly steps?: readonly (readonly [tex: string, note: string])[];
  readonly solution?: string;
  readonly trap?: string;
}

export const tex = String.raw;
export const py = String.raw;
