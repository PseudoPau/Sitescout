export type BusinessFamily = "beverage" | "light_food" | "retail" | "service";
export type MarketProfile =
  | "major_city"
  | "regional_city"
  | "county_town"
  | "rural";

export interface BusinessModel {
  id: BusinessFamily;
  label: string;
  aliases: string[];
  area: number;
  ticketPrice: number;
  grossMargin: number;
  staffCount: number;
  referenceDailyUnits: number;
  monthlyOverhead: number;
  equipmentCost: number;
  openingInventory: number;
  fitoutPerSqm: number;
  operatingDays: number;
}

export interface MarketModel {
  id: MarketProfile;
  label: string;
  monthlyRentPerSqm: number;
  monthlySalaryPerStaff: number;
  costFactor: number;
}

export const BUSINESS_MODELS: Record<BusinessFamily, BusinessModel> = {
  beverage: {
    id: "beverage",
    label: "饮品",
    aliases: [
      "咖啡",
      "茶饮",
      "奶茶",
      "果汁",
      "饮品",
      "甜品饮品",
      "coffee",
      "tea",
    ],
    area: 35,
    ticketPrice: 24,
    grossMargin: 0.68,
    staffCount: 2,
    referenceDailyUnits: 90,
    monthlyOverhead: 4500,
    equipmentCost: 90000,
    openingInventory: 12000,
    fitoutPerSqm: 2200,
    operatingDays: 30,
  },
  light_food: {
    id: "light_food",
    label: "轻餐",
    aliases: [
      "轻餐",
      "烘焙",
      "面包",
      "早餐",
      "小吃",
      "便当",
      "简餐",
      "沙拉",
      "bakery",
    ],
    area: 55,
    ticketPrice: 30,
    grossMargin: 0.6,
    staffCount: 3,
    referenceDailyUnits: 80,
    monthlyOverhead: 7000,
    equipmentCost: 140000,
    openingInventory: 18000,
    fitoutPerSqm: 2400,
    operatingDays: 30,
  },
  retail: {
    id: "retail",
    label: "零售",
    aliases: [
      "零售",
      "便利店",
      "花店",
      "文创",
      "杂货",
      "礼品",
      "服装",
      "生鲜",
      "retail",
    ],
    area: 50,
    ticketPrice: 42,
    grossMargin: 0.42,
    staffCount: 2,
    referenceDailyUnits: 65,
    monthlyOverhead: 4000,
    equipmentCost: 55000,
    openingInventory: 90000,
    fitoutPerSqm: 1600,
    operatingDays: 30,
  },
  service: {
    id: "service",
    label: "服务",
    aliases: [
      "服务",
      "美甲",
      "美容",
      "维修",
      "宠物洗护",
      "工作室",
      "摄影",
      "理发",
      "service",
    ],
    area: 45,
    ticketPrice: 110,
    grossMargin: 0.72,
    staffCount: 2,
    referenceDailyUnits: 18,
    monthlyOverhead: 4500,
    equipmentCost: 65000,
    openingInventory: 10000,
    fitoutPerSqm: 1900,
    operatingDays: 26,
  },
};

export const MARKET_MODELS: Record<MarketProfile, MarketModel> = {
  major_city: {
    id: "major_city",
    label: "大城市",
    monthlyRentPerSqm: 420,
    monthlySalaryPerStaff: 7800,
    costFactor: 1.18,
  },
  regional_city: {
    id: "regional_city",
    label: "普通城市",
    monthlyRentPerSqm: 230,
    monthlySalaryPerStaff: 5600,
    costFactor: 1,
  },
  county_town: {
    id: "county_town",
    label: "县镇",
    monthlyRentPerSqm: 115,
    monthlySalaryPerStaff: 4100,
    costFactor: 0.82,
  },
  rural: {
    id: "rural",
    label: "乡村",
    monthlyRentPerSqm: 55,
    monthlySalaryPerStaff: 3400,
    costFactor: 0.7,
  },
};

export function inferBusinessFamily(value: string): BusinessFamily | null {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;

  const matches = Object.values(BUSINESS_MODELS).filter((model) =>
    model.aliases.some((alias) => normalized.includes(alias.toLowerCase())),
  );

  return matches.length === 1 ? matches[0].id : null;
}

export function inferMarketProfile(address: string): MarketProfile {
  if (/[村乡屯]|农场/.test(address)) return "rural";
  if (/[县镇]/.test(address)) return "county_town";
  if (/北京|上海|广州|深圳/.test(address)) return "major_city";
  return "regional_city";
}
