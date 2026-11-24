import type { Research } from "../types/simulation";

export const DEMO_RESEARCH: Research = {
  mode: "demo", point: { lng: 121.47, lat: 31.23, name: "青禾街 · 虚构街区" },
  queriedAt: "2026-11-24T00:00:00.000Z", radius: 500, poiCount: 0,
  evidence: [
    { title: "一条想象中的社区街道", detail: "住宅、沿街小店与公交站构成这个教学场景，没有进行真实地图查询。", source: "教学场景", url: "", kind: "demo" },
    { title: "先给需求一个假设", detail: "默认 40 单/日是参考价下的需求情景，不是经过店门的人数，也不是实测销量。", source: "模型假设", url: "", kind: "demo" },
    { title: "现实里还要去看看", detail: "核实租金与付款方式，分时段观察目标顾客，询问店铺能否经营餐饮。", source: "待现场确认", url: "", kind: "gap" },
  ],
  suggestions: ["先保留周转金，再考虑装修升级。", "副业开店要确认自己能守店多久，再安排雇员。", "顾客需求未知，试试需求下降后是否仍有足够现金。"],
};
