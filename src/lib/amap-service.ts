import {
  inferMarketProfile,
  type BusinessFamily,
} from "../../skills/sitescout/scripts/models.ts";
import type {
  LocationPoint,
  LocationResearch,
  Place,
  ProviderPoi,
  ProviderResponse,
} from "../types/location.ts";

export class ResearchError extends Error {
  code: string;
  choices: LocationPoint[];
  constructor(code: string, choices: LocationPoint[] = []) {
    super(code);
    this.code = code;
    this.choices = choices;
  }
}
export async function queryAmap(
  path: string,
  params: Record<string, string>,
): Promise<ProviderResponse> {
  const key = process.env.AMAP_WEB_SERVICE_KEY;
  if (!key) throw new ResearchError("NOT_CONFIGURED");
  const url = new URL(path, "https://restapi.amap.com");
  Object.entries({ ...params, key }).forEach(([name, value]) =>
    url.searchParams.set(name, value),
  );
  const response = await fetch(url, {
    signal: AbortSignal.timeout(6500),
    cache: "no-store",
  });
  if (!response.ok) throw new ResearchError("PROVIDER_ERROR");
  const data: ProviderResponse = await response.json();
  if (data.status !== "1") throw new ResearchError("PROVIDER_ERROR");
  return data;
}
export function validPoint(lng: unknown, lat: unknown): boolean {
  return (
    typeof lng === "number" &&
    typeof lat === "number" &&
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= 73 &&
    lng <= 136 &&
    lat >= 3 &&
    lat <= 54
  );
}
function asText(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}
function distanceMeters(
  lng1: number,
  lat1: number,
  lng2: number,
  lat2: number,
): number {
  const radians = Math.PI / 180;
  const dLat = (lat2 - lat1) * radians,
    dLng = (lng2 - lng1) * radians;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * radians) *
      Math.cos(lat2 * radians) *
      Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function toPlace(poi: ProviderPoi, group?: Place["group"]): Place | null {
  const [lng, lat] = (poi.location ?? "").split(",").map(Number);
  if (!validPoint(lng, lat) || !poi.name) return null;
  const type = poi.typecode ?? "";
  return {
    id: poi.id ?? `${lng},${lat},${poi.name}`,
    lng,
    lat,
    name: poi.name,
    type: poi.type ?? "",
    address: asText(poi.address),
    tel: poi.tel ?? poi.business?.tel ?? "",
    group:
      group ??
      (type.startsWith("1203")
        ? "residential"
        : type.startsWith("1202") || type.startsWith("1201")
          ? "office"
          : type.startsWith("15")
            ? "transport"
            : "shop"),
  };
}
export async function researchLocation(input: {
  address?: string;
  lng?: number;
  lat?: number;
  business: string;
  family: BusinessFamily;
}): Promise<LocationResearch> {
  let { lng, lat } = input;
  let name = input.address ?? "地图选择的位置",
    admin = name;
  if (input.address) {
    const response = await queryAmap("/v3/geocode/geo", {
      address: input.address,
    });
    const choices = (response.geocodes ?? [])
      .map((g) => {
        const [x, y] = g.location.split(",").map(Number);
        return { lng: x, lat: y, name: g.formatted_address };
      })
      .filter((p) => validPoint(p.lng, p.lat));
    if (!choices.length) throw new ResearchError("NOT_FOUND");
    if (
      choices.length > 1 ||
      (/省|市|区县|区|县|乡镇/.test(response.geocodes?.[0]?.level ?? "未知") &&
        !/道路|门牌/.test(response.geocodes?.[0]?.level ?? ""))
    ) {
      throw new ResearchError("AMBIGUOUS", choices.slice(0, 6));
    }
    ({ lng, lat, name } = choices[0]);
    admin = `${response.geocodes?.[0]?.province ?? ""}${asText(response.geocodes?.[0]?.city)}${asText(response.geocodes?.[0]?.district)}`;
  }
  if (!validPoint(lng, lat)) throw new ResearchError("INVALID_LOCATION");
  const warnings: string[] = [];
  if (input.address && name !== input.address && !/\d+号/.test(name))
    warnings.push("定位结果未精确到门牌；可在地图上移动标点修正。 ");
  if (!input.address) {
    try {
      const data = await queryAmap("/v3/geocode/regeo", {
        location: `${lng},${lat}`,
        extensions: "base",
      });
      name = data.regeocode?.formatted_address || name;
      const c = data.regeocode?.addressComponent;
      admin = `${c?.province ?? ""}${asText(c?.city)}${c?.district ?? ""}`;
    } catch {
      warnings.push("地址名称暂未查到，保留所选坐标。");
    }
  }
  const base = {
    location: `${lng},${lat}`,
    radius: "500",
    page_size: "25",
    page_num: "1",
    show_fields: "business",
  };
  const defaults: Record<BusinessFamily, string> = {
    beverage: "咖啡|茶饮",
    light_food: "餐饮",
    retail: "零售",
    service: "生活服务",
  };
  const results = await Promise.allSettled([
    queryAmap("/v5/place/around", {
      ...base,
      types: "120100|120200|120300|150500|150700",
    }),
    queryAmap("/v5/place/around", {
      ...base,
      keywords: input.business || defaults[input.family],
    }),
    queryAmap("/v5/place/around", {
      ...base,
      keywords: "房产中介",
      radius: "2000",
    }),
  ]);
  function places(index: number, group?: Place["group"]): Place[] {
    const result = results[index];
    if (result.status === "rejected") {
      warnings.push(
        ["周边场所暂未查到", "相关店样本暂未查到", "附近咨询机构暂未查到"][
          index
        ],
      );
      return [];
    }
    return (result.value.pois ?? [])
      .map((p) => toPlace(p, group))
      .filter(
        (p): p is Place =>
          p !== null &&
          distanceMeters(lng!, lat!, p.lng, p.lat) <=
            (index === 2 ? 2000 : 500),
      );
  }
  const context = places(0),
    peers = places(1, "peer"),
    contacts = places(2, "contact");
  const market = /北京|上海|广州|深圳/.test(admin)
    ? "major_city"
    : inferMarketProfile(`${admin}${name}`);
  return {
    point: { lng: lng!, lat: lat!, name },
    queriedAt: new Date().toISOString(),
    radius: 500,
    market,
    admin,
    places: context,
    peers,
    contacts,
    warnings,
  };
}
