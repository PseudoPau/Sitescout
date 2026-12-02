"use client";

import { useEffect, useRef, useState } from "react";
import type {
  AmapApi,
  MapInstance,
  MapPin,
  MarkerInstance,
} from "@/types/amap";
import type { LocationPoint, Place, ProviderConfig } from "@/types/location";

let loading: Promise<AmapApi> | null = null;
function loadMap(config: ProviderConfig): Promise<AmapApi> {
  if (window.AMap) return Promise.resolve(window.AMap);
  if (loading) return loading;
  loading = new Promise<AmapApi>((resolve, reject) => {
    window._AMapSecurityConfig = {
      serviceHost: `${window.location.origin}/_AMapService`,
    };
    const script = document.createElement("script");
    const timer = window.setTimeout(() => {
      script.remove();
      reject(new Error("地图加载超时"));
    }, 12000);
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(config.mapKey)}`;
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      if (window.AMap) resolve(window.AMap);
      else reject(new Error("地图初始化失败"));
    };
    script.onerror = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error("地图连接失败"));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}
export interface LocationMapProps {
  pins: MapPin[];
  places: Place[];
  focus: LocationPoint | null;
  picking: boolean;
  panelExpanded: boolean;
  comparing: boolean;
  onCompare?(id: string): void;
  onPoint(point: LocationPoint): void;
  onSite(id: string): void;
  onMove(id: string): void;
  onDelete(id: string): void;
  onPlace(place: Place): void;
}
export default function LocationMap(props: LocationMapProps) {
  const holder = useRef<HTMLDivElement>(null),
    map = useRef<MapInstance | null>(null);
  const callbacks = useRef(props),
    initialFocus = useRef(props.focus);
  const overlayEvent = useRef(0);
  const [status, setStatus] = useState("正在连接地图"),
    [enabled, setEnabled] = useState(false),
    [attempt, setAttempt] = useState(0);
  const [zoom, setZoom] = useState(15);
  const [openPin, setOpenPin] = useState<string | null>(null);
  const focusLng = props.focus?.lng;
  const focusLat = props.focus?.lat;
  useEffect(() => {
    callbacks.current = props;
  });
  useEffect(() => {
    let disposed = false;
    const controller = new AbortController();
    async function init() {
      try {
        const response = await fetch("/api/config", {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(5000),
          ]),
        });
        if (!response.ok) throw new Error("地图配置暂不可用");
        const config: ProviderConfig = await response.json();
        if (!config.mapEnabled) throw new Error("地图未配置");
        const api = await loadMap(config);
        if (disposed || !holder.current) return;
        const center = initialFocus.current;
        const owned = new api.Map(holder.current, {
          zoom: 15,
          center: center ? [center.lng, center.lat] : [121.4737, 31.2304],
          viewMode: "2D",
          mapStyle: "amap://styles/whitesmoke",
          features: ["bg", "road", "building"],
          resizeEnable: true,
        });
        map.current = owned;
        owned.on("zoomend", () => setZoom(owned.getZoom()));
        owned.on("click", (e) => {
          const target = e.originEvent?.target;
          if (
            Date.now() - overlayEvent.current < 500 ||
            (target instanceof Element &&
              target.closest(
                ".map-marker,.place-marker,.analysis-panel,.map-search,.location-draft,.workspace-notice,.picking-banner,[data-map-overlay]",
              ))
          )
            return;
          setOpenPin(null);
          callbacks.current.onPoint({
            lng: Number(e.lnglat.getLng().toFixed(6)),
            lat: Number(e.lnglat.getLat().toFixed(6)),
            name: "地图所选位置",
          });
        });
        setEnabled(true);
        setStatus("地图：高德地图");
      } catch (error) {
        if (!disposed) {
          setEnabled(false);
          setStatus(
            `${error instanceof Error ? error.message : "地图暂不可用"}，可填写地址继续`,
          );
        }
      }
    }
    void init();
    return () => {
      disposed = true;
      controller.abort();
      map.current?.destroy();
      map.current = null;
    };
  }, [attempt]);
  useEffect(() => {
    if (
      !enabled ||
      focusLng === undefined ||
      focusLat === undefined ||
      !holder.current
    )
      return;
    const mapInstance = map.current;
    const recenter = () => {
      mapInstance?.setCenter([focusLng, focusLat]);
      const box = holder.current?.getBoundingClientRect();
      const panel = holder.current
        ?.closest(".workspace")
        ?.querySelector("[data-map-panel],.analysis-panel")
        ?.getBoundingClientRect();
      if (!box || !panel || !props.panelExpanded) return;
      if (panel.top < box.height / 3)
        mapInstance?.panBy(-(panel.width + 20) / 2, 0);
      else mapInstance?.panBy(0, (panel.top + 125) / 2 - box.height / 2);
    };
    let frame = requestAnimationFrame(recenter);
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(recenter);
    });
    observer.observe(holder.current);
    const panelElement = holder.current
      .closest(".workspace")
      ?.querySelector("[data-map-panel],.analysis-panel");
    if (panelElement) observer.observe(panelElement);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [enabled, focusLng, focusLat, props.panelExpanded, props.comparing]);
  useEffect(() => {
    if (!enabled || !map.current || !window.AMap) return;
    const markers: MarkerInstance[] = [];
    const api = window.AMap;
    for (const pin of props.pins) {
      const wrapper = document.createElement("div");
      wrapper.className = `map-marker ${pin.selected ? "selected" : ""} ${pin.compared ? "compared" : ""} ${pin.label === "2" ? "second" : ""} ${openPin === pin.id ? "open" : ""}`;
      let actionClick = false;
      wrapper.addEventListener(
        "pointerdown",
        (event) => {
          overlayEvent.current = Date.now();
          actionClick =
            event.target instanceof Element &&
            !!event.target.closest(".pin-actions");
        },
        true,
      );
      wrapper.addEventListener(
        "mousedown",
        () => {
          overlayEvent.current = Date.now();
        },
        true,
      );
      wrapper.addEventListener(
        "touchstart",
        () => {
          overlayEvent.current = Date.now();
        },
        { capture: true, passive: true },
      );
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pin-button";
      button.textContent = `铺 ${pin.label}`;
      button.setAttribute(
        "aria-label",
        `查看铺位${pin.label}：${pin.point.name}`,
      );
      button.onclick = (e) => {
        e.stopPropagation();
        actionClick = false;
        setOpenPin(pin.id);
        callbacks.current.onSite(pin.id);
      };
      wrapper.append(button);
      const actions = document.createElement("div");
      actions.className = "pin-actions";
      for (const [text, action] of [
        ["移动", () => callbacks.current.onMove(pin.id)],
        ...(props.onCompare
          ? [["对比", () => callbacks.current.onCompare?.(pin.id)] as const]
          : []),
        ["删除", () => callbacks.current.onDelete(pin.id)],
      ] as const) {
        const item = document.createElement("button");
        item.type = "button";
        item.textContent = text;
        item.onclick = (e) => {
          e.stopPropagation();
          actionClick = true;
          action();
        };
        actions.append(item);
      }
      wrapper.append(actions);
      const marker = new api.Marker({
        position: [pin.point.lng, pin.point.lat],
        content: wrapper,
        anchor: "bottom-center",
        zIndex: pin.selected ? 150 : 120,
        bubble: false,
      });
      marker.on("click", () => {
        overlayEvent.current = Date.now();
        if (!actionClick) {
          setOpenPin(pin.id);
          callbacks.current.onSite(pin.id);
        }
      });
      marker.setMap(map.current);
      markers.push(marker);
    }
    const peers = props.places.filter((place) => place.group === "peer");
    const context = props.places.filter((place) => place.group !== "peer");
    const ordered: Place[] = [];
    for (
      let index = 0;
      index < Math.max(peers.length, context.length);
      index++
    ) {
      if (peers[index]) ordered.push(peers[index]);
      if (context[index]) ordered.push(context[index]);
    }
    const pointCells = new Set<string>();
    const labelPositions: Array<{ x: number; y: number }> = [];
    const scale = Math.pow(2, zoom) / 360;
    // 仅疏排标注，完整查询样本仍保留在资料列表；不以数量推断客流。
    for (const place of zoom >= 15 ? ordered : []) {
      const x = place.lng * scale * 256;
      const y =
        (Math.log(Math.tan(Math.PI / 4 + (place.lat * Math.PI) / 360)) *
          scale *
          256 *
          180) /
        Math.PI;
      const pointCell = `${Math.floor(x / 48)}:${Math.floor(y / 36)}`;
      if (pointCells.has(pointCell)) continue;
      pointCells.add(pointCell);
      if (pointCells.size > 18) break;
      const showLabel =
        labelPositions.length < 6 &&
        !labelPositions.some(
          (position) =>
            Math.abs(position.x - x) < 150 && Math.abs(position.y - y) < 26,
        );
      if (showLabel) labelPositions.push({ x, y });
      const button = document.createElement("button");
      button.type = "button";
      button.className = `place-marker ${place.group}`;
      if (showLabel) {
        const label = document.createElement("span");
        label.className = "place-label";
        label.textContent = place.name;
        button.append(label);
      }
      button.setAttribute("aria-label", place.name);
      button.addEventListener(
        "pointerdown",
        () => {
          overlayEvent.current = Date.now();
        },
        true,
      );
      button.onclick = (e) => {
        e.stopPropagation();
        callbacks.current.onPlace(place);
      };
      const marker = new api.Marker({
        position: [place.lng, place.lat],
        content: button,
        anchor: "center",
        zIndex: 70,
        bubble: false,
      });
      marker.on("click", () => {
        overlayEvent.current = Date.now();
        callbacks.current.onPlace(place);
      });
      marker.setMap(map.current);
      markers.push(marker);
    }
    return () => {
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [props.pins, props.places, props.onCompare, enabled, openPin, zoom]);
  return (
    <div className={`map-shell ${props.picking ? "picking" : ""}`}>
      <div ref={holder} className="real-map" aria-label="铺位地图" />
      {!enabled && (
        <div className="map-fallback">
          <span className="fallback-symbol">⌖</span>
          <h2>从一个真实地址开始</h2>
          <p>
            {status.startsWith("正在")
              ? "连接期间也可以先填写地址。"
              : "地图暂不可用，仍可填写地址算账。"}
          </p>
          <button type="button" onClick={() => setAttempt((v) => v + 1)}>
            重试地图
          </button>
        </div>
      )}
      <div className="map-status" role="status">
        {status}
      </div>
    </div>
  );
}
