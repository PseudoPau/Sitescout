import type { BusinessFamily, MarketProfile } from "../../../../skills/sitescout/scripts/models.ts";
import type { OperatingPlan, OperatingResult } from "../../../../skills/sitescout/scripts/engine.ts";
import type { LocationPoint, LocationResearch, Place } from "../../../types/location.ts";

export type IndustryFamilyId = BusinessFamily;
export type MarketTierId = MarketProfile;
export type PlaceGroup = Place["group"];
export type MapPoint = LocationPoint;
export type PlaceItem = Place;
export type ResearchData = LocationResearch;
export type ShopPlan = OperatingPlan;
export type EvaluationResult = OperatingResult;
export type { ExtractedQuote } from "../../../types/quote.ts";

export type ValueSource = "reference" | "user" | "quote";
export type ChecklistStatus = "todo" | "verified" | "risk";

export interface AskChecklistItem {
  id: string;
  category: "money" | "permit" | "exit";
  label: string;
  askPrompt: string;
  status: ChecklistStatus;
  note?: string;
}

export interface FieldObservation {
  period: string;
  passing: number;
  entering: number;
  buying: number;
}

export interface PhotoPreview {
  url: string;
  name: string;
}

export interface SiteRecord {
  id: string;
  label: string;
  address: string;
  point: MapPoint | null;
  business: string;
  family: IndustryFamilyId;
  market: MarketTierId;
  plan: ShopPlan;
  edited: Partial<Record<keyof ShopPlan, boolean>>;
  sources: Partial<Record<keyof ShopPlan, ValueSource>>;
  strategy: string;
  previousPlan?: ShopPlan;
  strategyKeys?: (keyof ShopPlan)[];
  research: ResearchData | null;
  researchStatus: "loading" | "ready" | "partial" | "error";
  researchError: string;
  revision: number;
  lease: string;
  observation: FieldObservation | null;
  checklist: Record<string, ChecklistStatus>;
  quoteText?: string;
}

export interface WorkspaceState {
  sites: SiteRecord[];
  activeId: string | null;
  compareIds: string[];
  comparing: boolean;
}

export interface LocationDraft {
  address: string;
  point: MapPoint | null;
  business: string;
  family: IndustryFamilyId | "";
  rent: string;
  area: string;
  movingId?: string;
}

export type ActivePanelTab =
  | "report"
  | "intake"
  | "ask"
  | "evidence"
  | "ledger";
