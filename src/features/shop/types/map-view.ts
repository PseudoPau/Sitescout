import type { LocationMapProps } from "../../../components/location-map";
import type { MapPoint } from "./sitescout";

export type MapViewProps = Omit<LocationMapProps, "focus"> & {
  focus?: MapPoint | null;
  isMobile: boolean;
};
