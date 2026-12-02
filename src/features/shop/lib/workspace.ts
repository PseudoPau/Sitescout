import type {
  AskChecklistItem,
  ChecklistStatus,
  IndustryFamilyId,
  MapPoint,
  MarketTierId,
  ResearchData,
  ShopPlan,
  SiteRecord,
  WorkspaceState,
} from "../types/sitescout.ts";
import { INDUSTRY_PRESETS, MARKET_PRESETS } from "./engine.ts";

export const EMPTY_WORKSPACE: WorkspaceState = {
  sites: [],
  activeId: null,
  compareIds: [],
  comparing: false,
};

export const ASK_CHECKLIST_TEMPLATES: Omit<AskChecklistItem, "status">[] = [
  {
    id: "rent_terms",
    category: "money",
    label: "押付方式与免租装修期",
    askPrompt: "押几付几？装修免租期可以给几天？",
  },
  {
    id: "rent_escalation",
    category: "money",
    label: "合同期与每年涨租幅度",
    askPrompt: "租期签几年？从第几年开始递增、每年涨多少？",
  },
  {
    id: "extra_fees",
    category: "money",
    label: "物业费、水电单价及公摊",
    askPrompt: "物业费每月多少？商业水电一度多少钱、有没有公摊？",
  },
  {
    id: "transfer_items",
    category: "money",
    label: "转让费及设备清单归属",
    askPrompt: "转让费里包哪些现成设备和货架？有没有写进交接清单？",
  },
  {
    id: "utility_exhaust",
    category: "permit",
    label: "上下水、排烟与电力容量",
    askPrompt: "铺内有没有独立上下水和排烟管道？总电表是多少千瓦？",
  },
  {
    id: "license_check",
    category: "permit",
    label: "房产证用途与办证许可",
    askPrompt: "房本是商业用途吗？能不能配合办理营业执照和食品/行业许可？",
  },
  {
    id: "prev_reason",
    category: "exit",
    label: "上家业态与搬走真实原因",
    askPrompt: "上一家开了多久、为什么不做了？原合同还剩多久？",
  },
  {
    id: "exit_clause",
    category: "exit",
    label: "转租权与提前解约违约金",
    askPrompt: "如果以后做不下去，合同允不允许中途转租？提前退租怎么扣押金？",
  },
];

export function createDefaultPlan(
  family: IndustryFamilyId,
  market: MarketTierId,
): ShopPlan {
  const s = INDUSTRY_PRESETS[family];
  const n = MARKET_PRESETS[market];
  return {
    rent: Math.round(s.area * n.monthlyRentPerSqm),
    area: s.area,
    ticket: s.ticketPrice,
    unitCost: +(s.ticketPrice * (1 - s.grossMargin)).toFixed(2),
    fee: 0,
    staff: s.staffCount,
    wage: n.monthlySalaryPerStaff,
    ownerPay: Math.round(0.8 * n.monthlySalaryPerStaff),
    ownerWorks: true,
    days: s.operatingDays,
    orders: s.referenceDailyUnits,
    overhead: Math.round(s.monthlyOverhead * n.costFactor),
    property: 0,
    equipment: Math.round(s.equipmentCost * n.costFactor),
    fitout: Math.round(s.fitoutPerSqm * n.costFactor),
    inventory: Math.round(s.openingInventory * n.costFactor),
    transfer: 0,
    depositMonths: 2,
    prepaidMonths: 1,
    runwayMonths: 3,
    budget: null,
    storeType: "还没确定",
  };
}

export function detectMarketTier(address: string): MarketTierId {
  if (/北京|上海|广州|深圳/.test(address)) return "major_city";
  if (/[村乡屯]|农场/.test(address)) return "rural";
  if (/[县镇]/.test(address)) return "county_town";
  return "regional_city";
}

export function buildDefaultChecklist(): Record<string, ChecklistStatus> {
  const map: Record<string, ChecklistStatus> = {};
  for (const item of ASK_CHECKLIST_TEMPLATES) {
    map[item.id] = "todo";
  }
  return map;
}

export function createSiteRecord(
  id: string,
  label: string,
  address: string,
  point: MapPoint | null,
  business: string,
  family: IndustryFamilyId,
): SiteRecord {
  const market = detectMarketTier(address);
  return {
    id,
    label,
    address,
    point,
    business,
    family,
    market,
    plan: createDefaultPlan(family, market),
    edited: {},
    sources: {},
    strategy: "按行业参考算",
    research: null,
    researchStatus: "loading",
    researchError: "",
    revision: 0,
    lease: "",
    observation: null,
    checklist: buildDefaultChecklist(),
  };
}

export function selectActiveSite(
  state: WorkspaceState,
  siteId: string,
): WorkspaceState {
  if (!state.sites.some((s) => s.id === siteId)) return state;
  return { ...state, activeId: siteId, comparing: false };
}

export function toggleCompareSite(
  state: WorkspaceState,
  siteId: string,
  replaceId?: string,
): WorkspaceState {
  if (!state.sites.some((s) => s.id === siteId)) return state;
  if (state.compareIds.includes(siteId)) {
    return { ...state, comparing: state.compareIds.length === 2 };
  }
  if (
    state.compareIds.length === 2 &&
    !state.compareIds.includes(replaceId ?? "")
  ) {
    return state;
  }
  const nextCompareIds =
    state.compareIds.length === 2
      ? state.compareIds.map((id) => (id === replaceId ? siteId : id))
      : [...state.compareIds, siteId];

  return {
    ...state,
    compareIds: nextCompareIds,
    comparing: nextCompareIds.length === 2,
  };
}

export function removeFromCompare(
  state: WorkspaceState,
  siteId: string,
): WorkspaceState {
  const nextCompareIds = state.compareIds.filter((id) => id !== siteId);
  return {
    ...state,
    compareIds: nextCompareIds,
    comparing: nextCompareIds.length === 2,
    activeId: nextCompareIds[0] ?? state.activeId,
  };
}

export function deleteSiteRecord(state: WorkspaceState, siteId: string): WorkspaceState {
  const next = removeFromCompare(state, siteId);
  const sites = state.sites.filter((site) => site.id !== siteId);
  return {
    ...next,
    sites,
    activeId: sites.some((site) => site.id === next.activeId)
      ? next.activeId
      : (sites.at(-1)?.id ?? null),
  };
}

export function moveSitePoint(site: SiteRecord, point: MapPoint): SiteRecord {
  return {
    ...site,
    address: point.name,
    point,
    revision: site.revision + 1,
    research: null,
    researchStatus: "loading",
    researchError: "",
    observation: null,
  };
}

export function shuffleSiteStrategy(
  site: SiteRecord,
  counter: number,
): Partial<SiteRecord> {
  const defaults = createDefaultPlan(site.family, site.market);
  const current = site.plan;
  const presets: {
    keys: (keyof ShopPlan)[];
    patch: Partial<ShopPlan>;
    label: string;
  }[] = [
    {
      keys: ["staff", "ownerWorks"],
      patch: { staff: Math.max(0, current.staff - 1), ownerWorks: true },
      label: "少雇一位，自己多上手",
    },
    {
      keys: ["ticket", "unitCost"],
      patch: {
        ticket: Math.min(1e9, +(1.12 * current.ticket).toFixed(1)),
        unitCost: Math.min(1e9, +(1.15 * current.unitCost).toFixed(1)),
      },
      label: "把每单做得更值一些",
    },
    {
      keys: ["equipment", "fitout"],
      patch: {
        equipment: Math.round(0.7 * defaults.equipment),
        fitout: Math.round(0.7 * defaults.fitout),
      },
      label: "轻装开店，先试一试",
    },
  ];

  let pickedIdx = counter % presets.length;
  for (let i = 0; i < presets.length; i++) {
    const idx = (counter + i) % presets.length;
    const candidate = presets[idx];
    if (
      Object.entries(candidate.patch).some(
        ([k, v]) => current[k as keyof ShopPlan] !== v,
      )
    ) {
      pickedIdx = idx;
      break;
    }
  }

  const chosen = presets[pickedIdx];
  const nextEdited = { ...site.edited };
  const nextSources = { ...site.sources };
  for (const key of chosen.keys) {
    nextEdited[key] = true;
    nextSources[key] = "user";
  }

  return {
    plan: { ...current, ...chosen.patch },
    previousPlan: current,
    strategyKeys: chosen.keys,
    strategy: chosen.label,
    edited: nextEdited,
    sources: nextSources,
  };
}

export function undoSiteStrategy(site: SiteRecord): SiteRecord {
  if (!site.previousPlan) return site;
  const restored = { ...site.plan };
  for (const key of site.strategyKeys ?? []) {
    Object.assign(restored, { [key]: site.previousPlan[key] });
  }
  return {
    ...site,
    plan: restored,
    previousPlan: undefined,
    strategyKeys: undefined,
    strategy: "已换回上一版",
  };
}

export function applyLocationResearch(
  site: SiteRecord,
  research: ResearchData,
  revision: number,
): SiteRecord {
  if (site.revision !== revision) return site;
  const plan = { ...site.plan };
  const defaults = createDefaultPlan(site.family, research.market);
  for (const key of Object.keys(defaults) as (keyof ShopPlan)[]) {
    if (!site.edited[key] && site.sources[key] !== "quote")
      Object.assign(plan, { [key]: defaults[key] });
  }
  return {
    ...site,
    plan,
    market: research.market,
    point: research.point,
    address: /^地图所选/.test(site.address)
      ? research.point.name
      : site.address,
    research,
    researchStatus: research.warnings.length ? "partial" : "ready",
    researchError: "",
  };
}
