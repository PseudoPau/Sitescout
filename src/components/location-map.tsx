"use client";

import { useEffect, useRef, useState } from "react";
import type { AmapApi, MapInstance, MapProps, MarkerInstance } from "@/types/amap";
import type { ProviderConfig } from "@/types/simulation";

let loading: Promise<AmapApi> | null = null;
function loadMap(config: ProviderConfig): Promise<AmapApi> {
  if (window.AMap) return Promise.resolve(window.AMap);
  if (loading) return loading;
  loading = new Promise<AmapApi>((resolve, reject) => {
    if (config.securityCode) window._AMapSecurityConfig = { securityJsCode: config.securityCode };
    const script = document.createElement("script");
    const timer = window.setTimeout(() => reject(new Error("地图加载超时，请稍后重试")), 12000);
    script.src = "https://webapi.amap.com/maps?v=2.0&key=" + encodeURIComponent(config.mapKey ?? "");
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      if (window.AMap) resolve(window.AMap);
      else reject(new Error("地图未能初始化，请检查配置"));
    };
    script.onerror = () => { clearTimeout(timer); reject(new Error("地图连接失败，请检查网络")); };
    document.head.appendChild(script);
  }).catch((error: unknown) => { loading = null; throw error; });
  return loading;
}

export default function LocationMap({ point, onSelect }: MapProps) {
  const holder = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapInstance | null>(null);
  const markerRef = useRef<MarkerInstance | null>(null);
  const selectRef = useRef(onSelect);
  const [status, setStatus] = useState("正在检查地图服务");
  const [enabled, setEnabled] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { selectRef.current = onSelect; }, [onSelect]);
  useEffect(() => {
    let disposed = false;
    let owned: MapInstance | null = null;
    async function init() {
      try {
        const response = await fetch("/api/config", { signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error("地图配置暂不可用");
        const config: ProviderConfig = await response.json();
        if (!config.mapEnabled) {
          if (!disposed) setStatus("地图服务尚未配置 · 可直接填写候选地址");
          return;
        }
        const api = await loadMap(config);
        if (disposed || !holder.current) return;
        const map = new api.Map(holder.current, { zoom: 16, center: [121.47, 31.23], viewMode: "2D" });
        owned = map; mapRef.current = map;
        const marker = new api.Marker({ position: [121.47, 31.23] });
        marker.setMap(map); markerRef.current = marker;
        map.on("click", event => {
          const lng = Number(event.lnglat.getLng().toFixed(6));
          const lat = Number(event.lnglat.getLat().toFixed(6));
          selectRef.current({ lng, lat, name: "地图选中的候选位置" });
        });
        setEnabled(true); setStatus("点地图，选一间属于你的店");
      } catch (error) {
        if (!disposed) setStatus(error instanceof Error ? error.message : "地图暂不可用");
      }
    }
    void init();
    return () => { disposed = true; owned?.destroy(); mapRef.current = null; markerRef.current = null; };
  }, [attempt]);
  useEffect(() => {
    if (enabled && point.lng!==null && point.lat!==null) {
      mapRef.current?.setCenter([point.lng, point.lat]);
      markerRef.current?.setPosition([point.lng, point.lat]);
    }
  }, [point, enabled]);

  return <div className="location-map">
    <div ref={holder} className={enabled ? "real-map" : "real-map hidden"} aria-label="候选铺位地图" />
    {!enabled && <svg viewBox="0 0 700 400" role="img" aria-label="虚构街区示意图，非真实地图" className="neighborhood">
      <defs><pattern id="park" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="2" fill="#b6d8ba" /></pattern></defs>
      <rect width="700" height="400" fill="#eaf0e8" /><path d="M0 200H700M350 0V400M0 375L700 25" stroke="#fff" strokeWidth="46" />
      <path d="M0 200H700M350 0V400" stroke="#dce3d9" strokeWidth="2" strokeDasharray="9 9" />
      <rect x="45" y="35" width="160" height="115" rx="22" fill="url(#park)" />
      <text x="90" y="100" fill="#447456" fontSize="18">口袋公园</text>
      {[ [240,35], [430,45], [535,42], [70,260], [220,280], [430,255], [550,250] ].map(([x,y],i)=><g key={i}>
        <rect x={x} y={y+8} width="80" height="75" rx="10" fill="#ced8cf" />
        <rect x={x} y={y} width="80" height="70" rx="10" fill={i===5?"#f2b78c":"#e0e5dc"} stroke="#b5c7b7" />
        <path d={`M${x+15} ${y+20}h12m10 0h12m10 0h8m-52 20h12m10 0h12`} stroke="#aabdad" strokeWidth="5" />
      </g>)}
      <path d="M390 158a25 25 0 1 1 50 0c0 20-25 39-25 39s-25-19-25-39" fill="#dd673f" />
      <circle cx="415" cy="155" r="9" fill="#fff" />
      <rect x="453" y="130" width="176" height="45" rx="13" fill="white" />
      <text x="469" y="158" fontSize="16" fill="#30483d">你的小店可以在这里</text>
      <text x="20" y="382" fontSize="14" fill="#596d5c">青禾街 · 虚构教学街区</text>
    </svg>}
    <div className="map-caption"><span>{status}</span>{!enabled && <button className="text-button" onClick={()=>setAttempt(a=>a+1)}>重新检查</button>}</div>
  </div>;
}
