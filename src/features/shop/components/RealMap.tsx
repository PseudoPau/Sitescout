"use client";
import LocationMap from "@/components/location-map";
import type { MapViewProps } from "../types/map-view";
export function RealMap(props: MapViewProps) {
  return <LocationMap {...props} focus={props.focus ?? null} />;
}
