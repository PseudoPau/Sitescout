import { DEFAULT_DECISION, DEFAULT_SETUP } from "./simulation.ts";
import { DEMO_RESEARCH } from "./research.ts";
import type { Decision, Run, Setup } from "../types/simulation.ts";
import type { GuestPromise, OpeningOption, OpeningReason, ShopIdentity, TimeCommitment } from "../types/game.ts";

export const REASON_OPTIONS: OpeningOption<OpeningReason>[] = [
  { value: "belonging", symbol: "⌂", title: "有一个属于自己的地方", description: "让店里有我的样子。" },
  { value: "business", symbol: "↗", title: "证明我能经营好生意", description: "把一门小生意做明白。" },
  { value: "escape", symbol: "◌", title: "离开现在的生活节奏", description: "换一种更具体的日常。" },
];

export const TIME_OPTIONS: OpeningOption<TimeCommitment>[] = [
  { value: "hands_on", symbol: "☀", title: "大部分时间亲自守店", description: "每周 48 小时 · 不请店员" },
  { value: "side_job", symbol: "◐", title: "保留原工作兼顾", description: "每周 18 小时 · 请 1 位店员" },
  { value: "delegate", symbol: "◎", title: "尽早交给员工", description: "每周 6 小时 · 请 2 位店员" },
];

export const PROMISE_OPTIONS: OpeningOption<GuestPromise>[] = [
  { value: "speed", symbol: "≫", title: "出杯快", description: "低价 · 更多需求" },
  { value: "familiarity", symbol: "☺", title: "像熟人一样被记住", description: "均衡价格 · 社区常客" },
  { value: "craft", symbol: "✦", title: "咖啡和细节值得专程来", description: "更高投入 · 精品价格" },
];

const reasonValues = new Set(REASON_OPTIONS.map(option => option.value));
const timeValues = new Set(TIME_OPTIONS.map(option => option.value));
const promiseValues = new Set(PROMISE_OPTIONS.map(option => option.value));

export function validateShopIdentity(value: unknown): value is ShopIdentity {
  if (!value || typeof value !== "object") return false;
  const identity = value as ShopIdentity;
  const name = typeof identity.name === "string" ? identity.name.trim() : "";
  return name.length >= 2 && name.length <= 12 && name === identity.name
    && reasonValues.has(identity.reason) && timeValues.has(identity.time) && promiseValues.has(identity.promise);
}

export function openingSetup(identity: ShopIdentity): Setup {
  const timeSetup: Record<TimeCommitment, Pick<Setup, "ownerHours">> = {
    hands_on: { ownerHours: 48 },
    side_job: { ownerHours: 18 },
    delegate: { ownerHours: 6 },
  };
  const promiseSetup: Record<GuestPromise, Pick<Setup, "fitout" | "dailyDemand">> = {
    speed: { fitout: "lean", dailyDemand: 48 },
    familiarity: { fitout: "lean", dailyDemand: 40 },
    craft: { fitout: "standard", dailyDemand: 32 },
  };
  return { ...DEFAULT_SETUP, ...timeSetup[identity.time], ...promiseSetup[identity.promise] };
}

export function openingDecision(identity: ShopIdentity): Decision {
  const staff: Record<TimeCommitment, Decision["staff"]> = { hands_on: 0, side_job: 1, delegate: 2 };
  const price: Record<GuestPromise, Decision["price"]> = { speed: 18, familiarity: 25, craft: 32 };
  return { ...DEFAULT_DECISION, staff: staff[identity.time], price: price[identity.promise] };
}

export function openingReasonLine(reason: OpeningReason): string {
  return {
    belonging: "想有一个真正属于自己的地方",
    business: "想证明自己能经营好一门生意",
    escape: "想换一种更贴近小店的生活节奏",
  }[reason];
}

export function createOpeningRun(identity: ShopIdentity, id: string, startedAt: string, seed = 7217): Run {
  const decision = openingDecision(identity);
  return {
    id,
    seed,
    setup: openingSetup(identity),
    research: {
      ...DEMO_RESEARCH,
      point: { ...DEMO_RESEARCH.point, name: "一条虚构的社区街道" },
      suggestions: ["先把这一年过完，再想下一间店。"],
    },
    decision,
    months: [],
    startedAt,
  };
}
