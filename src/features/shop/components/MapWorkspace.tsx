"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  GitCompareArrows,
  Plus,
  Search,
  X,
} from "lucide-react";
import type {
  ActivePanelTab,
  ChecklistStatus,
  LocationDraft,
  MapPoint,
  PhotoPreview,
  ResearchData,
  PlaceItem,
  ShopPlan,
  SiteRecord,
  WorkspaceState,
} from "@/features/shop/types/sitescout";
import {
  evaluatePlan,
  formatCurrency,
  inferIndustryFamily,
} from "@/features/shop/lib/engine";
import {
  applyLocationResearch,
  createSiteRecord,
  deleteSiteRecord,
  moveSitePoint,
  removeFromCompare,
  selectActiveSite,
  shuffleSiteStrategy,
  toggleCompareSite,
  undoSiteStrategy,
} from "@/features/shop/lib/workspace";
import type { MapViewProps } from "../types/map-view";
import { RealMap } from "./RealMap";
import { RequestContext } from "../lib/use-evaluation";
import { LocationDraftModal } from "@/features/shop/components/LocationDraftModal";
import { ShopReport } from "@/features/shop/components/ShopReport";
import { ComparisonView } from "@/features/shop/components/ComparisonView";
import {
  AskShopPanel,
  IntakePanel,
  PlaceDetailView,
  PlaceList,
} from "@/features/shop/components/SubViews";
import { AccountingLedgerView } from "@/features/shop/components/AccountingLedgerView";

interface MapWorkspaceProps {
  initialWorkspace: WorkspaceState;
  initialCollapsed?: boolean;
  isMobileViewport: boolean;
  request?: typeof fetch;
  MapView?: React.ComponentType<MapViewProps>;
}

export const MapWorkspace: React.FC<MapWorkspaceProps> = ({
  initialWorkspace,
  initialCollapsed = false,
  isMobileViewport,
  request = fetch,
  MapView = RealMap,
}) => {
  const [workspace, setWorkspace] = useState<WorkspaceState>(initialWorkspace);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState<LocationDraft | null>(null);
  const [activeTab, setActiveTab] = useState<ActivePanelTab>("report");
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [picking, setPicking] = useState(false);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<PlaceItem | null>(null);
  const [placeFilter, setPlaceFilter] = useState<"all" | "context" | "peer">(
    "all",
  );
  const [photosBySite, setPhotosBySite] = useState<
    Record<string, PhotoPreview[]>
  >({});
  const [deletedUndo, setDeletedUndo] = useState<{
    site: SiteRecord;
    compared: boolean;
  } | null>(null);
  const [reviewedOpen, setReviewedOpen] = useState(false);
  const [pickComparePrompt, setPickComparePrompt] = useState(false);
  const [openAssumptionsOnReturn, setOpenAssumptionsOnReturn] = useState(false);
  const [locationChoices, setLocationChoices] = useState<
    Record<string, { revision: number; points: MapPoint[] }>
  >({});
  const researchRequests = useRef(new Map<string, AbortController>());

  const labelCounterRef = useRef(
    Math.max(0, ...initialWorkspace.sites.map((s) => Number(s.label) || 0)),
  );
  const shuffleCounterRef = useRef(0);
  const photosRef = useRef(photosBySite);

  useEffect(() => {
    photosRef.current = photosBySite;
  }, [photosBySite]);

  useEffect(() => {
    const ownedRequests = researchRequests.current;
    return () => {
      Object.values(photosRef.current)
        .flat()
        .forEach((p) => URL.revokeObjectURL(p.url));
      ownedRequests.forEach((controller) => controller.abort());
    };
  }, []);

  useEffect(() => {
    for (const site of workspace.sites) {
      const key = `${site.id}:${site.revision}`;
      if (
        site.researchStatus !== "loading" ||
        researchRequests.current.has(key)
      )
        continue;
      const controller = new AbortController();
      researchRequests.current.set(key, controller);
      void (async () => {
        try {
          const response = await request("/api/research", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...(site.point
                ? { lng: site.point.lng, lat: site.point.lat }
                : { address: site.address }),
              business: site.business,
              family: site.family,
            }),
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(22000),
            ]),
          });
          const data = (await response.json()) as ResearchData & {
            error?: string;
            choices?: MapPoint[];
          };
          if (controller.signal.aborted) return;
          if (!response.ok) {
            if (data.choices)
              setLocationChoices((old) => ({
                ...old,
                [site.id]: { revision: site.revision, points: data.choices! },
              }));
            throw new Error(data.error || "周边暂时没有查到");
          }
          setWorkspace((old) => ({
            ...old,
            sites: old.sites.map((current) =>
              current.id === site.id
                ? applyLocationResearch(current, data, site.revision)
                : current,
            ),
          }));
        } catch (error) {
          if (controller.signal.aborted) return;
          setWorkspace((old) => ({
            ...old,
            sites: old.sites.map((current) =>
              current.id === site.id && current.revision === site.revision
                ? {
                    ...current,
                    researchStatus: "error",
                    researchError:
                      error instanceof Error && error.name === "TimeoutError"
                        ? "周边查询超时，可先调整费用算账。"
                        : error instanceof Error
                          ? error.message
                          : "周边查询失败",
                  }
                : current,
            ),
          }));
        }
      })();
    }
    for (const [key, controller] of researchRequests.current) {
      if (
        !workspace.sites.some((site) => key === `${site.id}:${site.revision}`)
      ) {
        controller.abort();
        researchRequests.current.delete(key);
      }
    }
  }, [workspace.sites, request]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (draft) {
        setDraft(null);
      } else if (selectedPlace) {
        setSelectedPlace(null);
      } else if (activeTab !== "report") {
        setActiveTab("report");
      } else if (picking) {
        setPicking(false);
        setMovingId(null);
        setPickComparePrompt(false);
        setNotice("");
      } else if (replaceTargetId) {
        setReplaceTargetId(null);
      } else if (reviewedOpen) {
        setReviewedOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [draft, selectedPlace, activeTab, picking, replaceTargetId, reviewedOpen]);

  const activeSite =
    workspace.sites.find((s) => s.id === workspace.activeId) ?? null;

  const comparedSites = useMemo(
    () =>
      workspace.compareIds
        .map((id) => workspace.sites.find((s) => s.id === id))
        .filter((s): s is SiteRecord => Boolean(s)),
    [workspace.compareIds, workspace.sites],
  );

  const isComparing = workspace.comparing && comparedSites.length === 2;
  const visibleSites = useMemo(
    () => (isComparing ? comparedSites : activeSite ? [activeSite] : []),
    [isComparing, comparedSites, activeSite],
  );

  const activeEval = useMemo(
    () => (activeSite ? evaluatePlan(activeSite.plan) : null),
    [activeSite],
  );

  const updateSite = (
    siteId: string,
    updater: (site: SiteRecord) => SiteRecord,
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      sites: prev.sites.map((s) => (s.id === siteId ? updater(s) : s)),
    }));
  };

  const handleSelectSite = (siteId: string) => {
    setWorkspace((prev) => selectActiveSite(prev, siteId));
    setCollapsed(false);
    setActiveTab("report");
    setSelectedPlace(null);
    setReviewedOpen(false);
    setOpenAssumptionsOnReturn(false);
  };

  const handleStartPick = (moveSiteId?: string) => {
    setMovingId(moveSiteId ?? null);
    setPicking(true);
    setCollapsed(true);
    setSelectedPlace(null);
    setDraft(null);
    setReviewedOpen(false);
    setNotice(
      moveSiteId
        ? "点地图移到新位置，或上方搜地址"
        : "点地图选对比铺位，或上方搜地址",
    );
  };

  const openDraftForPoint = (point: MapPoint | null, address: string) => {
    const targetMoveSite = workspace.sites.find((s) => s.id === movingId);
    setReviewedOpen(false);
    setPickComparePrompt(false);
    setDraft({
      address,
      point,
      business: targetMoveSite?.business ?? activeSite?.business ?? "",
      family: targetMoveSite?.family ?? activeSite?.family ?? "",
      rent: "",
      area: "",
      movingId: targetMoveSite?.id,
    });
  };

  const handleCompareButtonClick = () => {
    setSelectedPlace(null);
    setActiveTab("report");
    setCollapsed(false);

    if (isComparing) {
      setWorkspace((prev) => ({ ...prev, comparing: false }));
      setPickComparePrompt(false);
      return;
    }

    if (workspace.compareIds.length === 2) {
      setWorkspace((prev) => ({ ...prev, comparing: true }));
      return;
    }

    if (!activeSite) return;

    if (!workspace.compareIds.includes(activeSite.id)) {
      const otherSites = workspace.sites.filter((s) => s.id !== activeSite.id);
      setWorkspace((prev) => toggleCompareSite(prev, activeSite.id));
      if (workspace.compareIds.length === 0) {
        if (otherSites.length > 0) {
          setPickComparePrompt(true);
        } else {
          handleStartPick();
        }
      }
      return;
    }

    const otherSites = workspace.sites.filter((s) => s.id !== activeSite.id);
    if (otherSites.length > 0) {
      setPickComparePrompt((v) => !v);
    } else {
      handleStartPick();
    }
  };

  const handleCompareActionFromPin = (siteId: string) => {
    if (
      workspace.compareIds.length === 2 &&
      !workspace.compareIds.includes(siteId)
    ) {
      setReplaceTargetId(siteId);
      setCollapsed(false);
      return;
    }
    setWorkspace((prev) => toggleCompareSite(prev, siteId));
    setCollapsed(false);
    setActiveTab("report");
  };

  const handleDeleteSite = (siteId: string) => {
    const target = workspace.sites.find((s) => s.id === siteId);
    if (!target) return;
    setDeletedUndo({
      site: target,
      compared: workspace.compareIds.includes(siteId),
    });
    setWorkspace((prev) => deleteSiteRecord(prev, siteId));
    setActiveTab("report");
    setSelectedPlace(null);
    setPickComparePrompt(false);
    setNotice(`已删除铺位 ${target.label}，可撤销。`);
  };

  const handlePlanChange = (
    siteId: string,
    key: keyof ShopPlan,
    value: ShopPlan[keyof ShopPlan],
  ) => {
    updateSite(siteId, (s) => ({
      ...s,
      plan: { ...s.plan, [key]: value },
      edited: { ...s.edited, [key]: true },
      sources: { ...s.sources, [key]: "user" },
    }));
  };

  const handleApplyQuote = (
    siteId: string,
    patch: Partial<ShopPlan>,
    quoteText: string,
  ) => {
    const target = workspace.sites.find((site) => site.id === siteId);
    if (!target) return;
    try {
      evaluatePlan({ ...target.plan, ...patch });
    } catch {
      setNotice("报价数字无效，请核对面积和金额后再填入。");
      return;
    }
    const keys = Object.keys(patch) as (keyof ShopPlan)[];
    updateSite(siteId, (s) => {
      const nextEdited = { ...s.edited };
      const nextSources = { ...s.sources };
      for (const k of keys) {
        nextEdited[k] = true;
        nextSources[k] = "quote";
      }

      return {
        ...s,
        plan: { ...s.plan, ...patch },
        edited: nextEdited,
        sources: nextSources,
        quoteText,
      };
    });
    setActiveTab("report");
    setNotice(`已填入 ${keys.length} 项报价并重算。`);
  };

  const handleToggleChecklist = (
    siteId: string,
    itemId: string,
    nextStatus: ChecklistStatus,
  ) => {
    updateSite(siteId, (s) => ({
      ...s,
      checklist: { ...s.checklist, [itemId]: nextStatus },
    }));
  };

  const handleConfirmDraft = () => {
    if (!draft) return;
    const business = draft.business.trim();
    const address = draft.address.trim();
    const family = inferIndustryFamily(business) ?? draft.family;

    if (!address || !business || !family) {
      return {
        error: "请补充地址和想开的店；不能识别时选一个成本类别。",
      };
    }
    if (address.length > 120 || business.length > 60) {
      return { error: "地址限 120 字，业态限 60 字。" };
    }

    const duplicate =
      draft.point &&
      workspace.sites.find(
        (s) =>
          s.id !== draft.movingId &&
          s.point &&
          Math.abs(s.point.lng - draft.point!.lng) < 1e-5 &&
          Math.abs(s.point.lat - draft.point!.lat) < 1e-5,
      );
    if (duplicate) {
      handleSelectSite(duplicate.id);
      setDraft(null);
      setPicking(false);
      setMovingId(null);
      setNotice("这个位置已经看过，已打开原来的资料。");
      return;
    }

    for (const [label, raw] of [
      ["租金", draft.rent],
      ["面积", draft.area],
    ] as const) {
      if (
        raw.trim() &&
        (!Number.isFinite(Number(raw)) ||
          Number(raw) < (label === "面积" ? 0.1 : 0) ||
          Number(raw) > 1e9)
      ) {
        return { error: `请填写有效的${label}` };
      }
    }

    if (draft.movingId) {
      const targetId = draft.movingId;
      updateSite(targetId, (s) => {
        const moved = draft.point
          ? moveSitePoint(s, draft.point)
          : {
              ...s,
              address,
              point: null,
              research: null,
              researchStatus: "loading" as const,
              researchError: "",
              revision: s.revision + 1,
              observation: null,
            };
        return moved;
      });
      setPhotosBySite((prev) => {
        const next = { ...prev };
        (next[targetId] ?? []).forEach((p) => URL.revokeObjectURL(p.url));
        delete next[targetId];
        return next;
      });
      handleSelectSite(targetId);
    } else {
      labelCounterRef.current += 1;
      const newSite = createSiteRecord(
        crypto.randomUUID(),
        String(labelCounterRef.current),
        address,
        draft.point,
        business,
        family,
      );

      if (activeSite && activeSite.family === family) {
        const copyKeys: (keyof ShopPlan)[] = [
          "ticket",
          "unitCost",
          "fee",
          "staff",
          "wage",
          "ownerPay",
          "ownerWorks",
          "days",
          "orders",
          "storeType",
        ];
        for (const key of copyKeys) {
          Object.assign(newSite.plan, { [key]: activeSite.plan[key] });
          if (activeSite.edited[key]) {
            newSite.edited[key] = true;
            newSite.sources[key] = activeSite.sources[key] ?? "user";
          }
        }
      }

      if (draft.rent.trim()) {
        newSite.plan.rent = Number(draft.rent);
        newSite.edited.rent = true;
        newSite.sources.rent = "user";
      }
      if (draft.area.trim()) {
        newSite.plan.area = Number(draft.area);
        newSite.edited.area = true;
        newSite.sources.area = "user";
      }

      setWorkspace((prev) => {
        const base: WorkspaceState = {
          ...prev,
          sites: [...prev.sites, newSite],
          activeId: newSite.id,
          comparing: false,
        };
        return picking && prev.compareIds.length === 1
          ? toggleCompareSite(base, newSite.id)
          : base;
      });
      setActiveTab("report");
      setCollapsed(false);
    }

    setDraft(null);
    setPicking(false);
    setMovingId(null);
    setNotice("");
  };

  const pins = useMemo(
    () =>
      workspace.sites
        .filter((s): s is SiteRecord & { point: MapPoint } => Boolean(s.point))
        .map((s) => ({
          id: s.id,
          label: s.label,
          business: s.business,
          point: s.point,
          selected: s.id === workspace.activeId,
          compared: workspace.compareIds.includes(s.id),
        })),
    [workspace.sites, workspace.activeId, workspace.compareIds],
  );

  const places = useMemo(() => {
    const map = new Map<string, PlaceItem>();
    for (const s of visibleSites) {
      const list =
        placeFilter === "peer"
          ? s.research?.peers
          : placeFilter === "context"
            ? s.research?.places
            : [...(s.research?.places ?? []), ...(s.research?.peers ?? [])];
      list?.forEach((p) => map.set(p.id, p));
    }
    return [...map.values()];
  }, [visibleSites, placeFilter]);

  const otherCandidateSites = workspace.sites.filter(
    (s) => !workspace.compareIds.includes(s.id),
  );

  return (
    <RequestContext.Provider value={request}>
      <main className="workspace relative w-full h-full overflow-hidden bg-[#efeeea]">
        <MapView
          focus={selectedPlace ?? draft?.point ?? activeSite?.point ?? null}
          pins={pins}
          places={places}
          picking={picking || !workspace.sites.length}
          isMobile={isMobileViewport}
          panelExpanded={!collapsed && Boolean(activeSite)}
          comparing={isComparing}
          onPoint={(pt) => openDraftForPoint(pt, pt.name)}
          onSite={(id) => {
            handleSelectSite(id);
            setPicking(false);
            setMovingId(null);
          }}
          onMove={(id) => handleStartPick(id)}
          onCompare={handleCompareActionFromPin}
          onDelete={handleDeleteSite}
          onPlace={(place) => {
            setSelectedPlace(place);
            setCollapsed(false);
          }}
        />

        {/* Top-Left Search Only (Clean Map Top) */}
        <header
          data-map-overlay
          className={`absolute z-20 flex flex-col ${
            isMobileViewport
              ? "top-3 left-3 right-3 gap-1.5"
              : "top-5 left-5 w-[348px] gap-2"
          }`}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!searchQuery.trim()) return;
              openDraftForPoint(null, searchQuery.trim());
            }}
            className="flex items-center gap-2 px-3 py-0.5 md:py-1 bg-white rounded-2xl shadow-md"
          >
            <Search size={15} className="text-[#697568] shrink-0" />
            <input
              aria-label="搜索铺位地址"
              placeholder="搜街道、门牌号或点地图"
              value={searchQuery}
              maxLength={120}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-w-0 border-0 bg-transparent text-base md:text-sm text-[#1e271e] focus:outline-none py-1.5 md:py-2"
            />
            {searchQuery.trim() && (
              <button
                type="submit"
                className="min-h-[34px] px-3 rounded-xl bg-[#2c5b40] text-white text-xs font-semibold whitespace-nowrap"
              >
                确定
              </button>
            )}
          </form>

          {picking && !draft && (
            <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-white rounded-xl shadow-md">
              <span className="text-xs font-medium text-[#1e271e]">
                {movingId ? "点地图移到新位置" : "点地图选另一家对比"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPicking(false);
                  setMovingId(null);
                  setCollapsed(false);
                  setNotice("");
                }}
                className="min-h-[34px] px-2 text-xs font-semibold text-[#2c5b40]"
              >
                取消
              </button>
            </div>
          )}

          {isMobileViewport && notice && !draft && !picking && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 px-3.5 py-2 bg-white rounded-xl shadow-md text-xs"
            >
              <span className="text-[#1e271e]">{notice}</span>
              <div className="flex items-center gap-1 shrink-0">
                {deletedUndo && (
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspace((prev) => {
                        const next: WorkspaceState = {
                          ...prev,
                          sites: [...prev.sites, deletedUndo.site],
                          activeId: deletedUndo.site.id,
                        };
                        return deletedUndo.compared &&
                          next.compareIds.length < 2
                          ? toggleCompareSite(next, deletedUndo.site.id)
                          : next;
                      });
                      setDeletedUndo(null);
                      setNotice("");
                    }}
                    className="min-h-[34px] px-2 rounded-lg font-semibold text-[#2c5b40] bg-[#e8f0e6]"
                  >
                    撤销
                  </button>
                )}
                <button
                  type="button"
                  aria-label="关闭提示"
                  onClick={() => {
                    setNotice("");
                    setDeletedUndo(null);
                  }}
                  className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center text-[#697568]"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Quiet Empty Entry Hint */}
        {!workspace.sites.length && !draft && (
          <div
            className={`absolute pointer-events-none bg-white/95 backdrop-blur-sm rounded-2xl p-5 shadow-lg z-10 ${
              isMobileViewport
                ? "top-[72px] left-3 right-3"
                : "top-[82px] left-5 w-[348px]"
            }`}
          >
            <span className="text-xs font-semibold text-[#2c5b40] block mb-1">
              小店先算算
            </span>
            <h1 className="text-xl font-bold text-[#1e271e] tracking-tight">
              想在哪儿开一家店？
            </h1>
            <p className="text-xs text-[#697568] mt-1.5 leading-relaxed">
              点一下地图位置，或上方搜具体地址，直接看开店账本。
            </p>
          </div>
        )}

        {/* Location Confirmation Sheet / Card */}
        {draft && (
          <LocationDraftModal
            draft={draft}
            hasSites={workspace.sites.length > 0}
            isMobile={isMobileViewport}
            onChange={setDraft}
            onCancel={() => setDraft(null)}
            onConfirm={handleConfirmDraft}
          />
        )}

        {/* Fixed-Width, Zero-Tab Floating Card (Desktop) / Compact Half-Sheet (Mobile) */}
        {workspace.sites.length > 0 && activeSite && (
          <div
            className={`absolute z-15 flex flex-col transition-all duration-200 ${
              isMobileViewport
                ? collapsed
                  ? "bottom-[calc(32px+env(safe-area-inset-bottom))] left-3 right-3 gap-1.5"
                  : "bottom-[calc(32px+env(safe-area-inset-bottom))] left-0 right-0"
                : collapsed
                  ? "top-5 right-5 w-[300px] gap-2"
                  : "top-5 right-5 w-[420px] max-w-[calc(100%-40px)] max-h-[calc(100%-40px)] gap-2"
            }`}
          >
            <aside
              data-map-panel
              data-map-overlay
              aria-label="铺位分析工作区"
              className={`flex flex-col bg-white shadow-2xl overflow-hidden ${
                isMobileViewport
                  ? collapsed
                    ? "rounded-2xl"
                    : `rounded-[20px] border border-[#e5eae2] ${
                        activeTab === "report" && !isComparing && !selectedPlace
                          ? "max-h-[58dvh]"
                          : "max-h-[70dvh]"
                      }`
                  : collapsed
                    ? "rounded-2xl"
                    : "flex-1 min-h-0 rounded-2xl"
              }`}
            >
              {/* Mobile / Desktop Collapsed Dock — Single Clean Summary Bar */}
              {collapsed ? (
                <div className="w-full min-h-[52px] px-3.5 py-2 flex items-center justify-between gap-2 bg-white">
                  <button
                    type="button"
                    onClick={() => setCollapsed(false)}
                    className="flex-1 min-w-0 min-h-[40px] flex items-center gap-2 text-left"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#2c5b40] text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 font-mono-num">
                      {activeSite.label}
                    </span>
                    <span className="text-xs font-semibold text-[#1e271e] truncate">
                      {isComparing
                        ? `铺${comparedSites[0]?.label} vs 铺${comparedSites[1]?.label}`
                        : `${activeSite.business} · ${
                            activeEval?.breakEvenOrders ?? "—"
                          }单保本`}
                    </span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleCompareButtonClick}
                      className="min-h-[38px] px-2.5 rounded-xl bg-[#f4f6f2] text-xs font-medium text-[#1e271e]"
                    >
                      {isComparing ? "单店" : "对比"}
                    </button>
                    <button
                      type="button"
                      aria-label="展开铺位账本"
                      onClick={() => setCollapsed(false)}
                      className="min-h-[38px] px-2.5 rounded-xl bg-[#e8f0e6] text-xs font-semibold text-[#2c5b40] inline-flex items-center gap-1"
                    >
                      展开
                      <ChevronUp size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Mobile Sheet Handle */}
                  {isMobileViewport && (
                    <button
                      type="button"
                      aria-label="收起底部面板"
                      onClick={() => setCollapsed(true)}
                      className="w-full pt-2 pb-1 flex justify-center shrink-0 focus:outline-none"
                    >
                      <span className="w-9 h-1 rounded-full bg-[#d3dbd0]" />
                    </button>
                  )}

                  {/* Single Unified Header Bar */}
                  <div className="flex items-center justify-between gap-2 px-3.5 md:px-5 py-2 md:py-2.5 border-b border-[#eaeee8] shrink-0">
                    {selectedPlace || activeTab !== "report" ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedPlace) setSelectedPlace(null);
                          else {
                            setOpenAssumptionsOnReturn(false);
                            setActiveTab("report");
                          }
                        }}
                        className="min-h-[36px] -ml-1.5 px-2 rounded-lg text-xs font-semibold text-[#2c5b40] hover:bg-[#e8f0e6] inline-flex items-center gap-1"
                      >
                        <ArrowLeft size={14} />
                        {selectedPlace
                          ? "返回"
                          : `返回铺位 ${activeSite.label}`}
                      </button>
                    ) : isComparing ? (
                      <span className="text-sm font-bold text-[#1e271e]">
                        两铺对比
                      </span>
                    ) : (
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 shrink-0 rounded-full bg-[#2c5b40] text-white inline-flex items-center justify-center text-xs font-semibold font-mono-num">
                          {activeSite.label}
                        </span>
                        <strong className="text-sm md:text-base font-bold text-[#1e271e] truncate">
                          {activeSite.business}
                        </strong>
                        <span className="text-xs text-[#697568] truncate">
                          · {activeSite.address}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1 shrink-0">
                      {activeTab === "report" && !selectedPlace && (
                        <button
                          type="button"
                          onClick={handleCompareButtonClick}
                          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                            isComparing
                              ? "bg-[#e8f0e6] text-[#2c5b40]"
                              : "bg-[#f4f6f2] text-[#1e271e] hover:bg-[#e8f0e6]"
                          }`}
                        >
                          <GitCompareArrows size={13} />
                          {isComparing ? "回单店" : "对比"}
                        </button>
                      )}

                      <button
                        type="button"
                        aria-label="收起分析面板"
                        onClick={() => setCollapsed(true)}
                        className="min-h-[34px] min-w-[34px] rounded-lg text-[#697568] hover:bg-[#f4f7f2] inline-flex items-center justify-center"
                      >
                        <ChevronDown size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Scrollable Body */}
                  <div
                    key={`${activeSite.id}-${activeTab}-${selectedPlace?.id ?? ""}`}
                    className="overflow-y-auto overscroll-contain min-h-0"
                  >
                    {activeSite.researchStatus === "loading" && (
                      <p
                        className="px-4 py-2 text-xs text-[#646960]"
                        role="status"
                      >
                        正在查询真实周边，费用可以先改。
                      </p>
                    )}
                    {activeSite.researchStatus === "error" && (
                      <div
                        className="px-4 py-2 text-xs text-[#8a5314]"
                        role="status"
                      >
                        {activeSite.researchError}
                        <button
                          className="ml-2 min-h-[40px] underline"
                          onClick={() =>
                            updateSite(activeSite.id, (site) => ({
                              ...site,
                              revision: site.revision + 1,
                              researchStatus: "loading",
                              researchError: "",
                            }))
                          }
                        >
                          重试查询
                        </button>
                      </div>
                    )}
                    {locationChoices[activeSite.id]?.revision ===
                      activeSite.revision &&
                      activeSite.researchStatus === "error" && (
                        <div className="p-3 flex flex-col gap-1 text-xs">
                          <p>这个地址有多个位置，请选具体的一处：</p>
                          {locationChoices[activeSite.id].points.map(
                            (point) => (
                              <button
                                key={`${point.lng},${point.lat}`}
                                className="text-left min-h-[44px] rounded-xl bg-[#f6f6f1] p-2"
                                onClick={() => {
                                  updateSite(activeSite.id, (site) => ({
                                    ...moveSitePoint(site, point),
                                    observation: site.observation,
                                  }));
                                }}
                              >
                                {point.name} · {point.lng.toFixed(4)},{" "}
                                {point.lat.toFixed(4)}
                              </button>
                            ),
                          )}
                        </div>
                      )}
                    {pickComparePrompt &&
                      otherCandidateSites.length > 0 &&
                      !isComparing && (
                        <div className="m-3 mb-0 p-3 rounded-xl bg-[#f4f7f2] flex flex-col gap-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#1e271e]">
                              选哪家放在旁边对比？
                            </span>
                            <button
                              type="button"
                              onClick={() => setPickComparePrompt(false)}
                              className="text-[#697568]"
                            >
                              关闭
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {otherCandidateSites.map((cand) => (
                              <button
                                key={cand.id}
                                type="button"
                                onClick={() => {
                                  setWorkspace((prev) =>
                                    toggleCompareSite(prev, cand.id),
                                  );
                                  setPickComparePrompt(false);
                                  setActiveTab("report");
                                }}
                                className="min-h-[36px] px-2.5 rounded-xl bg-white text-xs font-medium text-[#1e271e] inline-flex items-center gap-1.5"
                              >
                                <span className="w-5 h-5 rounded-full bg-[#2c5b40] text-white text-xs font-semibold inline-flex items-center justify-center font-mono-num">
                                  {cand.label}
                                </span>
                                <span>
                                  {cand.business}（¥
                                  {formatCurrency(cand.plan.rent)}）
                                </span>
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleStartPick()}
                              className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-[#2c5b40]"
                            >
                              + 地图新选
                            </button>
                          </div>
                        </div>
                      )}

                    {replaceTargetId && comparedSites.length === 2 && (
                      <div className="m-3 mb-0 p-3 rounded-xl bg-[#fef6e7] flex flex-col gap-2">
                        <p className="text-xs font-medium text-[#8a5314]">
                          两家已经在对比了，替换哪一家？
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {comparedSites.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setWorkspace((prev) =>
                                  toggleCompareSite(
                                    prev,
                                    replaceTargetId,
                                    s.id,
                                  ),
                                );
                                setReplaceTargetId(null);
                                setActiveTab("report");
                              }}
                              className="min-h-[36px] px-3 rounded-lg bg-white text-xs font-semibold text-[#1e271e]"
                            >
                              替换铺位 {s.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setReplaceTargetId(null)}
                            className="min-h-[36px] px-3 text-xs text-[#697568]"
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    )}

                    {selectedPlace ? (
                      <PlaceDetailView
                        place={selectedPlace}
                        backLabel="返回"
                        onBack={() => setSelectedPlace(null)}
                      />
                    ) : activeTab === "report" ? (
                      isComparing ? (
                        <ComparisonView
                          sites={[comparedSites[0], comparedSites[1]]}
                          onPlan={handlePlanChange}
                          onRemove={(id) => {
                            setWorkspace((prev) => removeFromCompare(prev, id));
                            setActiveTab("report");
                            setNotice("已移出对比，原资料仍在。");
                          }}
                        />
                      ) : (
                        <ShopReport
                          key={`${activeSite.id}-${
                            openAssumptionsOnReturn ? "open" : "base"
                          }`}
                          site={activeSite}
                          initialShowAssumptions={openAssumptionsOnReturn}
                          onPlan={(key, val) =>
                            handlePlanChange(activeSite.id, key, val)
                          }
                          onShuffle={() => {
                            const cnt = shuffleCounterRef.current++;
                            updateSite(activeSite.id, (s) => ({
                              ...s,
                              ...shuffleSiteStrategy(s, cnt),
                            }));
                          }}
                          onUndo={() =>
                            updateSite(activeSite.id, undoSiteStrategy)
                          }
                          onOpenIntake={() => setActiveTab("intake")}
                          onOpenAsk={() => setActiveTab("ask")}
                          onOpenEvidence={() => setActiveTab("evidence")}
                          onOpenLedger={() => setActiveTab("ledger")}
                        />
                      )
                    ) : (
                      <section className="p-4 md:p-5 flex flex-col gap-3">
                        {activeTab === "ledger" ? (
                          <AccountingLedgerView
                            site={activeSite}
                            onEditParams={() => {
                              setOpenAssumptionsOnReturn(true);
                              setActiveTab("report");
                            }}
                          />
                        ) : activeTab === "intake" ? (
                          <IntakePanel
                            key={activeSite.id}
                            site={activeSite}
                            photos={photosBySite[activeSite.id] ?? []}
                            onPhotos={(next) =>
                              setPhotosBySite((prev) => ({
                                ...prev,
                                [activeSite.id]: next,
                              }))
                            }
                            onApplyQuote={(patch, quoteText) =>
                              handleApplyQuote(activeSite.id, patch, quoteText)
                            }
                            onObservation={(obs) =>
                              updateSite(activeSite.id, (s) => ({
                                ...s,
                                observation: obs,
                              }))
                            }
                          />
                        ) : activeTab === "ask" ? (
                          <AskShopPanel
                            key={activeSite.id}
                            site={activeSite}
                            onToggleChecklist={(itemId, nextStatus) =>
                              handleToggleChecklist(
                                activeSite.id,
                                itemId,
                                nextStatus,
                              )
                            }
                            onLease={(lease) =>
                              updateSite(activeSite.id, (s) => ({
                                ...s,
                                lease,
                              }))
                            }
                            onPlace={setSelectedPlace}
                          />
                        ) : (
                          <>
                            <div className="flex flex-wrap gap-1.5">
                              {(
                                [
                                  ["all", "全部"],
                                  ["context", "住宅办公"],
                                  ["peer", "同类店"],
                                ] as const
                              ).map(([id, label]) => (
                                <button
                                  key={id}
                                  type="button"
                                  aria-pressed={placeFilter === id}
                                  onClick={() => setPlaceFilter(id)}
                                  className={`min-h-[36px] px-3 rounded-xl text-xs font-medium ${
                                    placeFilter === id
                                      ? "bg-[#2c5b40] text-white"
                                      : "bg-[#f4f6f2] text-[#5a655a]"
                                  }`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                            <PlaceList
                              places={places}
                              onPlace={setSelectedPlace}
                            />
                            <p className="text-xs text-[#697568] leading-relaxed">
                              {activeSite.research
                                ? `高德地图公开资料 · ${activeSite.research.radius}米范围 · ${new Date(activeSite.research.queriedAt).toLocaleDateString("zh-CN")}查询。地图标注已疏排，列表保留本次样本。`
                                : "暂无周边资料；费用仍按参考条件计算。"}
                            </p>
                            {activeSite.research?.warnings.map((warning) => (
                              <p
                                className="text-xs text-[#8a5314]"
                                key={warning}
                              >
                                {warning}
                              </p>
                            ))}
                          </>
                        )}
                      </section>
                    )}
                  </div>

                  {/* Mobile Expanded Bottom Switcher Strip (Underneath Panel Content) */}
                  {isMobileViewport && (
                    <div className="relative shrink-0 border-t border-[#e8e8e0] bg-[#faf9f6] px-3.5 py-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        aria-expanded={reviewedOpen}
                        onClick={() => setReviewedOpen((o) => !o)}
                        className="min-h-[36px] px-2 -ml-1 rounded-lg text-xs font-semibold text-[#1e271e] hover:bg-[#eef2ec] inline-flex items-center gap-1"
                      >
                        <span>已看 {workspace.sites.length} 家</span>
                        <ChevronUp
                          size={13}
                          className={`transition-transform ${
                            reviewedOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartPick()}
                        className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#2c5b40] hover:bg-[#e8f0e6] inline-flex items-center gap-1"
                      >
                        <Plus size={13} />
                        再看一家
                      </button>

                      {reviewedOpen && (
                        <div className="absolute left-3 right-3 bottom-[calc(100%+6px)] bg-white rounded-2xl shadow-xl border border-[#eaeee8] p-2 z-40">
                          <div className="max-h-[34dvh] overflow-y-auto divide-y divide-[#f0f3ee]">
                            {workspace.sites.map((site) => (
                              <div
                                key={site.id}
                                className="flex items-center gap-1 py-1"
                              >
                                <button
                                  type="button"
                                  onClick={() => handleSelectSite(site.id)}
                                  className={`flex-1 min-w-0 min-h-[42px] px-2 rounded-xl text-left flex items-center gap-2 hover:bg-[#f4f7f2] ${
                                    site.id === workspace.activeId
                                      ? "bg-[#e8f0e6]/70"
                                      : ""
                                  }`}
                                >
                                  <span className="w-5 h-5 rounded-full bg-[#2c5b40] text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 font-mono-num">
                                    {site.label}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-xs font-semibold text-[#1e271e] truncate">
                                      {site.business} · ¥
                                      {formatCurrency(site.plan.rent)}
                                    </span>
                                    <span className="block text-xs text-[#697568] truncate">
                                      {site.address}
                                    </span>
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  aria-label={`删除铺位${site.label}`}
                                  onClick={() => handleDeleteSite(site.id)}
                                  className="min-h-[40px] min-w-[36px] rounded-lg text-[#697568] hover:bg-[#fef3f2] hover:text-[#b42318] inline-flex items-center justify-center shrink-0"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </aside>

            {/* Switcher Bar Directly Underneath the Collapsible Card (Desktop Always & Mobile Collapsed) */}
            {(!isMobileViewport || collapsed) && (
              <div className="relative shrink-0 flex items-center justify-between gap-2 bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg border border-[#eaeee8] px-3 py-1.5">
                <button
                  type="button"
                  aria-expanded={reviewedOpen}
                  onClick={() => setReviewedOpen((o) => !o)}
                  className="min-h-[34px] px-1.5 -ml-1 rounded-lg text-xs font-semibold text-[#1e271e] hover:bg-[#f4f7f2] inline-flex items-center gap-1"
                >
                  <span>已看 {workspace.sites.length} 家</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform ${
                      isMobileViewport || !collapsed
                        ? reviewedOpen
                          ? "rotate-0"
                          : "rotate-180"
                        : reviewedOpen
                          ? "rotate-180"
                          : ""
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => handleStartPick()}
                  className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[#2c5b40] hover:bg-[#e8f0e6] inline-flex items-center gap-1"
                >
                  <Plus size={13} />
                  在地图上再看一家
                </button>

                {reviewedOpen && (
                  <div
                    className={`absolute right-0 w-[300px] max-w-[calc(100vw-24px)] bg-white rounded-2xl shadow-xl border border-[#eaeee8] p-2 z-40 ${
                      isMobileViewport || !collapsed
                        ? "bottom-[calc(100%+6px)]"
                        : "top-[calc(100%+6px)]"
                    }`}
                  >
                    <div className="max-h-[36dvh] overflow-y-auto divide-y divide-[#f0f3ee]">
                      {workspace.sites.map((site) => (
                        <div
                          key={site.id}
                          className="flex items-center gap-1 py-1"
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectSite(site.id)}
                            className={`flex-1 min-w-0 min-h-[40px] md:min-h-[36px] px-2 rounded-xl text-left flex items-center gap-2 hover:bg-[#f4f7f2] ${
                              site.id === workspace.activeId
                                ? "bg-[#e8f0e6]/70"
                                : ""
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full bg-[#2c5b40] text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 font-mono-num">
                              {site.label}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-semibold text-[#1e271e] truncate">
                                {site.business} · ¥
                                {formatCurrency(site.plan.rent)}
                              </span>
                              <span className="block text-xs text-[#697568] truncate">
                                {site.address}
                              </span>
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={`删除铺位${site.label}`}
                            onClick={() => handleDeleteSite(site.id)}
                            className="min-h-[38px] min-w-[34px] rounded-lg text-[#697568] hover:bg-[#fef3f2] hover:text-[#b42318] inline-flex items-center justify-center shrink-0"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Desktop Bottom-Left Notice */}
        {!isMobileViewport && notice && !draft && (
          <div
            role="status"
            className="fixed bottom-12 left-5 max-w-[340px] flex items-center gap-2 px-3 py-2 bg-white rounded-xl shadow-md text-xs z-30"
          >
            <span className="text-[#1e271e]">{notice}</span>
            {deletedUndo && (
              <button
                type="button"
                onClick={() => {
                  setWorkspace((prev) => {
                    const next: WorkspaceState = {
                      ...prev,
                      sites: [...prev.sites, deletedUndo.site],
                      activeId: deletedUndo.site.id,
                    };
                    return deletedUndo.compared && next.compareIds.length < 2
                      ? toggleCompareSite(next, deletedUndo.site.id)
                      : next;
                  });
                  setDeletedUndo(null);
                  setNotice("");
                }}
                className="px-2 py-1 rounded-lg font-semibold text-[#2c5b40] bg-[#e8f0e6]"
              >
                撤销
              </button>
            )}
            <button
              type="button"
              aria-label="关闭提示"
              onClick={() => {
                setNotice("");
                setDeletedUndo(null);
              }}
              className="text-[#697568]"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </main>
    </RequestContext.Provider>
  );
};
