import { DEFAULT_DECISION, DEFAULT_SETUP } from "./simulation.ts";
import { DEMO_RESEARCH } from "./research.ts";
import type { Decision, Run, Setup } from "../types/simulation.ts";
import type { GuestPromise, OpeningOption, OpeningReason, ShopIdentity, TimeCommitment } from "../types/game.ts";

export const REASON_OPTIONS: OpeningOption<OpeningReason>[] = [
  { value: "belonging", symbol: "⌂", title: "有一个属于自己的地方", description: "想认识附近的人，也想让这间店有你的样子。" },
  { value: "business", symbol: "↗", title: "证明我能经营好生意", description: "想把账算明白，看看自己能不能做成一门小生意。" },
  { value: "escape", symbol: "◌", title: "离开现在的生活节奏", description: "想换一种日常，把时间花在看得见、摸得着的事上。" },
];

export const TIME_OPTIONS: OpeningOption<TimeCommitment>[] = [
  { value: "hands_on", symbol: "☀", title: "大部分时间亲自守店", description: "每周投入 48 小时，省下人手，也把生活交给小店。" },
  { value: "side_job", symbol: "◐", title: "保留原工作兼顾", description: "每周来 18 小时，请一位店员照看大部分营业时间。" },
  { value: "delegate", symbol: "◎", title: "尽早交给员工", description: "每周只来 6 小时，请两位店员维持店里的日常。" },
];

export const PROMISE_OPTIONS: OpeningOption<GuestPromise>[] = [
  { value: "speed", symbol: "≫", title: "出杯快", description: "价格亲切、流程利落，让赶时间的人愿意顺手带一杯。" },
  { value: "familiarity", symbol: "☺", title: "像熟人一样被记住", description: "记住常客的习惯，让这间店慢慢成为社区的一部分。" },
  { value: "craft", symbol: "✦", title: "咖啡和细节值得专程来", description: "多投入一些空间和产品，用更高的客单价换取余地。" },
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
