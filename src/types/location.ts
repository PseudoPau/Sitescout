import type { MarketProfile } from "../../skills/sitescout/scripts/models.ts";

export interface LocationPoint {
  lng: number;
  lat: number;
  name: string;
}
export interface Place extends LocationPoint {
  id: string;
  type: string;
  address: string;
  tel: string;
  group: "residential" | "office" | "transport" | "shop" | "peer" | "contact";
}
export interface LocationResearch {
  point: LocationPoint;
  queriedAt: string;
  radius: number;
  market: MarketProfile;
  admin: string;
  places: Place[];
  peers: Place[];
  contacts: Place[];
  warnings: string[];
}
export interface ProviderConfig {
  mapEnabled: boolean;
  researchEnabled: boolean;
  mapKey: string;
}
export interface ProviderPoi {
  id?: string;
  name?: string;
  location?: string;
  type?: string;
  typecode?: string;
  address?: string | string[];
  tel?: string;
  business?: { tel?: string };
}
export interface ProviderResponse {
  status: string;
  infocode?: string;
  geocodes?: Array<{
    formatted_address: string;
    location: string;
    province?: string;
    city?: string | string[];
    district?: string | string[];
    adcode?: string;
    level?: string;
  }>;
  regeocode?: {
    formatted_address?: string;
    addressComponent?: {
      province?: string;
      city?: string | string[];
      district?: string;
      adcode?: string;
    };
  };
  pois?: ProviderPoi[];
}
