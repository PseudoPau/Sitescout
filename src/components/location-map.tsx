"use client";

import { useEffect, useRef, useState } from "react";
import type { AmapApi, MapInstance, MapProps, MarkerInstance } from "@/types/amap";
import type { ProviderConfig } from "@/types/location";

let loading: Promise<AmapApi> | null = null;

function loadMap(config: ProviderConfig): Promise<AmapApi> {
  if (window.AMap) return Promise.resolve(window.AMap);
  if (loading) return loading;

  loading = new Promise<AmapApi>((resolve, reject) => {
    window._AMapSecurityConfig = { serviceHost: `${window.location.origin}/_AMapService` };
    const script = document.createElement("script");
    const timer = window.setTimeout(() => reject(new Error("地图加载超时")), 12_000);
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(config.mapKey)}`;
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      if (window.AMap) resolve(window.AMap);
      else reject(new Error("地图初始化失败"));
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("地图连接失败"));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

export default function LocationMap({ point, onSelect }: MapProps) {
  const holder = useRef<HTMLDivElement>(null);
  const initialPoint = useRef(point);
  const mapRef = useRef<MapInstance | null>(null);
  const markerRef = useRef<MarkerInstance | null>(null);
  const selectRef = useRef(onSelect);
  const [status, setStatus] = useState("正在检查地图");
  const [enabled, setEnabled] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let disposed = false;
    let owned: MapInstance | null = null;
    async function init() {
      try {
        const response = await fetch("/api/config", { signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error("地图配置不可用");
        const config: ProviderConfig = await response.json();
        if (!config.mapEnabled) {
          if (!disposed) setStatus("地图未配置，可直接填写地址");
          return;
        }
        const api = await loadMap(config);
        if (disposed || !holder.current) return;
        const center: [number, number] = initialPoint.current ? [initialPoint.current.lng, initialPoint.current.lat] : [121.47, 31.23];
        const map = new api.Map(holder.current, { zoom: 16, center, viewMode: "2D" });
        owned = map;
        mapRef.current = map;
        const marker = new api.Marker({ position: center });
        marker.setMap(map);
        markerRef.current = marker;
        map.on("click", (event) => {
          selectRef.current({
            lng: Number(event.lnglat.getLng().toFixed(6)),
            lat: Number(event.lnglat.getLat().toFixed(6)),
            name: "地图选中的位置",
          });
        });
        setEnabled(true);
        setStatus("点击地图选择铺位");
      } catch (error) {
        if (!disposed) setStatus(error instanceof Error ? `${error.message}，可填写地址` : "地图不可用，可填写地址");
      }
    }
    void init();
    return () => {
      disposed = true;
      owned?.destroy();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    if (enabled && point) {
      mapRef.current?.setCenter([point.lng, point.lat]);
      markerRef.current?.setPosition([point.lng, point.lat]);
    }
  }, [point, enabled]);

  return (
    <div className="map-shell">
      <div ref={holder} className={enabled ? "real-map" : "real-map is-hidden"} aria-label="候选铺位地图" />
      {!enabled && (
        <div className="map-fallback" role="img" aria-label="地图不可用时的地址输入提示">
          <div className="fallback-pin">⌖</div>
          <strong>地图暂不可用</strong>
          <span>在上方输入具体地址，评估仍可完成</span>
        </div>
      )}
      <div className="map-status">
        <span>{status}</span>
        {!enabled && <button onClick={() => setAttempt((value) => value + 1)}>重试</button>}
      </div>
    </div>
  );
}
