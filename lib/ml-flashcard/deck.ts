import type { CardText } from "./card.ts";
import { classical } from "./cards/classical.ts";
import { coding } from "./cards/coding.ts";
import { data } from "./cards/data.ts";
import { deepLearning } from "./cards/deep-learning.ts";
import { maths } from "./cards/maths.ts";
import { metrics } from "./cards/metrics.ts";
import { openEnded } from "./cards/open-ended.ts";
import { production } from "./cards/production.ts";
import { pytorch } from "./cards/pytorch.ts";
import { rag } from "./cards/rag.ts";
import { review } from "./cards/review.ts";
import { transformers } from "./cards/transformers.ts";
import { vision } from "./cards/vision.ts";

const TOPICS = {
  Metrics: metrics,
  "Data and validation": data,
  "Classical ML": classical,
  "Deep learning": deepLearning,
  PyTorch: pytorch,
  "Transformers and LLMs": transformers,
  "RAG and speech": rag,
  "Computer vision": vision,
  Production: production,
  Maths: maths,
  "Code review": review,
  Coding: coding,
  "Open-ended": openEnded,
} as const satisfies Record<string, readonly CardText[]>;

export type Topic = keyof typeof TOPICS;
export interface MlCard extends CardText {
  readonly topic: Topic;
}

export const TOPIC_NAMES = Object.keys(TOPICS) as Topic[];

// Mixing topics makes recall harder and stick better than studying one topic at a time.
function interleave(decks: readonly (readonly MlCard[])[]): MlCard[] {
  const longest = Math.max(...decks.map((deck) => deck.length));
  return Array.from({ length: longest }, (_, row) => decks.flatMap((deck) => deck[row] ?? [])).flat();
}

export const DECK = interleave(
  TOPIC_NAMES.map((topic) => TOPICS[topic].map((card: CardText) => ({ ...card, topic }))),
);
