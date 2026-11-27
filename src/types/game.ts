import type { Run } from "./simulation";

export type OpeningReason = "belonging" | "business" | "escape";
export type TimeCommitment = "hands_on" | "side_job" | "delegate";
export type GuestPromise = "speed" | "familiarity" | "craft";
export type GamePhase = "title" | "opening" | "location" | "setup" | "playing" | "review";

export interface ShopIdentity {
  name: string;
  reason: OpeningReason;
  time: TimeCommitment;
  promise: GuestPromise;
}

export interface OpeningOption<T extends string> {
  value: T;
  title: string;
  description: string;
  symbol: string;
}

export interface GameSaveData {
  version: 2;
  phase: "playing" | "review";
  identity: ShopIdentity;
  run: Run;
  baseline: Run | null;
}

export interface GameTitleProps {
  saved: GameSaveData | null;
  onNewGame: () => void;
  onContinue: () => void;
}

export interface GameOpeningProps {
  onBack: () => void;
  onComplete: (identity: ShopIdentity) => void;
}
