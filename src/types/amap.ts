import type { LocationPoint } from "./location";

export interface MapClick {
  lnglat: { getLng(): number; getLat(): number };
  originEvent?: Event;
}
export interface MapInstance {
  on(event: "click", callback: (event: MapClick) => void): void;
  on(event: "zoomend", callback: () => void): void;
  getZoom(): number;
  setCenter(center: [number, number]): void;
  setZoom(zoom: number): void;
  panBy(x: number, y: number): void;
  destroy(): void;
}
export interface MarkerInstance {
  setMap(map: MapInstance | null): void;
  on(event: "click", callback: () => void): void;
}
export interface AmapApi {
  Map: new (
    element: HTMLElement,
    options: Record<string, unknown>,
  ) => MapInstance;
  Marker: new (options: {
    position: [number, number];
    content: HTMLElement;
    anchor: string;
    zIndex?: number;
    bubble?: boolean;
  }) => MarkerInstance;
}
export interface MapPin {
  id: string;
  label: string;
  point: LocationPoint;
  selected: boolean;
  compared: boolean;
}
declare global {
  interface Window {
    AMap?: AmapApi;
    _AMapSecurityConfig?: { serviceHost: string };
  }
}
