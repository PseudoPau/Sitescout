export type Profile = "community" | "office";
export type Fitout = "lean" | "standard";
export type RentCycle = 1 | 3;
export type Phase = "location" | "setup" | "playing" | "review";
export interface LocationPoint { lng: number | null; lat: number | null; name: string }
export interface Evidence { title: string; detail: string; source: string; url: string; kind: "fact" | "gap" | "demo" | "user" }
export interface Research {
  mode: "demo" | "live" | "manual"; point: LocationPoint; queriedAt: string; radius: number;
  evidence: Evidence[]; suggestions: string[]; poiCount: number; suggestedProfile?: Profile;
}
export interface Setup {
  budget: number; rent: number; area: number; ownerHours: number; dailyDemand: number;
  profile: Profile; fitout: Fitout; rentCycle: RentCycle; transferFee: number;
  startupInvestment?: number; unitMaterialCost?: number; employeeWage?: number;
  monthlyOverhead?: number; depositMonths?: number;
}
export type ConfirmationState = "confirmed" | "assumed" | "unknown";
export interface SiteConditions {
  addressStatus: ConfirmationState; rentStatus: ConfirmationState;
  costStatus: ConfirmationState; trafficStatus: ConfirmationState;
  demandMethod: "orders" | "traffic"; dailyFootfall: number | null;
  conversionRate: number; trafficNote: string;
}
export interface Decision { price: number; staff: number; marketing: boolean; extendedHours: boolean }
export interface StoryEvent { title: string; description: string; demandFactor: number; extraCost: number }
export interface MonthResult {
  month: number; demand: number; served: number; lost: number; revenue: number;
  materials: number; wages: number; overhead: number; marketing: number; rentExpense: number;
  rentPaid: number; eventCost: number; operatingSurplus: number; cashChange: number; cash: number;
  ownerHours: number; decision: Decision; event: StoryEvent;
}
export interface Run {
  id: string; seed: number; setup: Setup; research: Research; decision: Decision;
  months: MonthResult[]; startedAt: string;
  conditions?: SiteConditions;
}
export interface Summary {
  cash: number; surplus: number; startup: number; deposit: number; prepaidRent: number;
  recovered: number; ownerHours: number; served: number; lost: number;
}
export interface SaveData { version: 1; phase: Phase; run: Run; baseline: Run | null }
export interface ProviderConfig { mapEnabled: boolean; researchEnabled: boolean; mapKey?: string; securityCode?: string }
export interface AmapPoi { id: string; name: string; address?: string; type?: string; location?: string }
export interface AmapResponse {
  status: string; info?: string; count?: string; pois?: AmapPoi[];
  geocodes?: { formatted_address: string; location: string }[];
}
export interface PeriodReport {
  id: string; title: string; startMonth: number; endMonth: number; complete: boolean;
  revenue: number; materials: number; wages: number; overhead: number; marketing: number;
  rentExpense: number; rentPaid: number; eventCost: number; operatingSurplus: number;
  cashChange: number; openingCash: number; closingCash: number;
  served: number; lost: number; ownerHours: number; months: MonthResult[];
}
