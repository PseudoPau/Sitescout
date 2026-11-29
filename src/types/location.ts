export interface LocationPoint {
  lng: number;
  lat: number;
  name: string;
}

export interface LocationEvidence {
  title: string;
  detail: string;
  source: string;
  url?: string;
  kind: "fact" | "gap";
}

export interface LocationResearch {
  point: LocationPoint;
  queriedAt: string;
  radius: number;
  poiCount: number;
  evidence: LocationEvidence[];
}

export interface ProviderConfig {
  mapEnabled: boolean;
  researchEnabled: boolean;
  mapKey: string;
}

export interface AmapResponse {
  status: string;
  geocodes?: Array<{ formatted_address: string; location: string }>;
  pois?: Array<{ id?: string; name?: string; type?: string }>;
}
