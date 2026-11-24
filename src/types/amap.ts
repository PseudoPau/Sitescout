import type { LocationPoint } from "./simulation";
export interface MapClick { lnglat: { getLng(): number; getLat(): number } }
export interface MapInstance {
  on(event: "click", callback: (event: MapClick) => void): void;
  setCenter(center: [number, number]): void; destroy(): void;
}
export interface MarkerInstance { setPosition(point: [number, number]): void; setMap(map: MapInstance): void }
export interface AmapApi {
  Map: new (element: HTMLElement, options: { zoom: number; center: [number, number]; viewMode: string }) => MapInstance;
  Marker: new (options: { position: [number, number] }) => MarkerInstance;
}
export interface MapProps { point: LocationPoint; onSelect(point: LocationPoint): void }
declare global {
  interface Window {
    AMap?: AmapApi;
    _AMapSecurityConfig?: { securityJsCode: string };
  }
}
