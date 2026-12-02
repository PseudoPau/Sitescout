"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { NumberField } from "./NumberField";
import { RequestContext } from "../lib/use-evaluation";
import { evaluatePlan } from "../lib/engine";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Copy,
  ExternalLink,
  Upload,
  X,
} from "lucide-react";
import type {
  ChecklistStatus,
  ExtractedQuote,
  FieldObservation,
  PhotoPreview,
  PlaceGroup,
  PlaceItem,
  ShopPlan,
  SiteRecord,
} from "@/features/shop/types/sitescout";
import {
  ASK_CHECKLIST_TEMPLATES,
} from "@/features/shop/lib/workspace";
import { parseQuoteText } from "@/lib/quote";

const GROUP_LABELS: Record<PlaceGroup, string> = {
  shop: "周边地点",
  peer: "相关店样本",
  residential: "居住场所",
  office: "办公场所",
  transport: "交通站点",
  contact: "公开咨询机构",
};

export const PlaceList: React.FC<{
  places: PlaceItem[];
  onPlace: (place: PlaceItem) => void;
}> = ({ places, onPlace }) => {
  if (!places.length) {
    return (
      <p className="text-xs text-[#697568] py-3">
        这次没有查到，不代表附近没有。
      </p>
    );
  }
  return (
    <div className="divide-y divide-[#eaeee8]">
      {places.map((place) => (
        <button
          key={place.id}
          type="button"
          onClick={() => onPlace(place)}
          className="w-full min-h-[48px] py-2.5 text-left flex items-center justify-between gap-2 hover:bg-[#f4f7f2] px-1 rounded-lg transition-colors"
        >
          <div className="min-w-0">
            <strong className="text-sm font-semibold text-[#1e271e] block truncate">
              {place.name}
            </strong>
            <span className="text-xs text-[#697568] block truncate">
              {place.address || place.type}
            </span>
          </div>
          <span className="text-xs text-[#2c5b40] shrink-0">
            {GROUP_LABELS[place.group] ?? "周边"}
          </span>
        </button>
      ))}
    </div>
  );
};

export const PlaceDetailView: React.FC<{
  place: PlaceItem;
  backLabel: string;
  onBack: () => void;
}> = ({ place, backLabel, onBack }) => (
  <section className="p-4 md:p-5 flex flex-col gap-3">
    <button
      type="button"
      onClick={onBack}
      className="min-h-[44px] -ml-2 px-2 self-start rounded-lg text-xs font-medium text-[#2c5b40] hover:bg-[#e8f0e6] inline-flex items-center gap-1"
    >
      <ArrowLeft size={15} />
      {backLabel}
    </button>

    <h2 className="text-base font-bold text-[#1e271e]">{place.name}</h2>
    <p className="text-sm text-[#1e271e]">{place.address || place.type}</p>
    <p className="text-xs text-[#697568]">
      公开地图资料，不代表实际客流或营业额。
    </p>
    {place.tel && (
      <p className="text-xs text-[#1e271e]">公开电话：{place.tel}</p>
    )}
    <a
      href={`https://uri.amap.com/marker?position=${place.lng},${place.lat}&name=${encodeURIComponent(
        place.name,
      )}`}
      target="_blank"
      rel="noreferrer"
      className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#2c5b40] hover:underline self-start"
    >
      在高德地图查看
      <ExternalLink size={14} />
    </a>
  </section>
);

export const IntakePanel: React.FC<{
  site: SiteRecord;
  photos: PhotoPreview[];
  onPhotos: (photos: PhotoPreview[]) => void;
  onApplyQuote: (patch: Partial<ShopPlan>, quoteText: string) => void;
  onObservation: (obs: FieldObservation) => void;
}> = ({
  site,
  photos,
  onPhotos,
  onApplyQuote,
  onObservation,
}) => {
  const request = useContext(RequestContext);
  const [rawText, setRawText] = useState(site.quoteText ?? "");
  const [photoStatus, setPhotoStatus] = useState("");
  const [showWalkCount, setShowWalkCount] = useState(Boolean(site.observation));

  const local = useMemo(() => parseQuoteText(rawText), [rawText]);
  const [remote, setRemote] = useState<{
    text: string;
    result: ExtractedQuote;
  } | null>(null);
  const parsed = remote?.text === rawText ? remote.result : local;
  useEffect(() => {
    if (!rawText.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await request("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: rawText }),
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(5000),
          ]),
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!controller.signal.aborted)
          setRemote({ text: rawText, result: data.result });
      } catch {
        /* 与服务端相同的规则，本地仍可提取。 */
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [rawText, request]);
  const [overrides, setOverrides] = useState<Partial<ExtractedQuote>>({});
  const merged: ExtractedQuote = {
    ...parsed,
    rent: overrides.rent !== undefined ? overrides.rent : parsed.rent,
    area: overrides.area !== undefined ? overrides.area : parsed.area,
    transfer:
      overrides.transfer !== undefined ? overrides.transfer : parsed.transfer,
    depositMonths:
      overrides.depositMonths !== undefined
        ? overrides.depositMonths
        : parsed.depositMonths,
    prepaidMonths:
      overrides.prepaidMonths !== undefined
        ? overrides.prepaidMonths
        : parsed.prepaidMonths,
    property:
      overrides.property !== undefined ? overrides.property : parsed.property,
  };

  const hasExtracted =
    merged.rent !== null ||
    merged.area !== null ||
    merged.transfer !== null ||
    merged.depositMonths !== null ||
    merged.prepaidMonths !== null ||
    merged.property !== null;

  const [period, setPeriod] = useState(site.observation?.period ?? "");
  const [passing, setPassing] = useState(
    site.observation ? String(site.observation.passing) : "",
  );
  const [entering, setEntering] = useState(
    site.observation ? String(site.observation.entering) : "",
  );
  const [buying, setBuying] = useState(
    site.observation ? String(site.observation.buying) : "",
  );
  const [obsStatus, setObsStatus] = useState("");

  const applyToLedger = () => {
    const patch: Partial<ShopPlan> = {};
    if (merged.rent !== null) patch.rent = merged.rent;
    if (merged.area !== null) patch.area = merged.area;
    if (merged.transfer !== null) patch.transfer = merged.transfer;
    if (merged.depositMonths !== null)
      patch.depositMonths = merged.depositMonths;
    if (merged.prepaidMonths !== null)
      patch.prepaidMonths = merged.prepaidMonths;
    if (merged.property !== null) patch.property = merged.property;
    try {
      evaluatePlan({ ...site.plan, ...patch });
    } catch {
      setPhotoStatus("请先核对有效的面积、租金和押付数字。");
      return;
    }
    onApplyQuote(patch, rawText);
  };

  const extractedRows: {
    key: keyof Pick<
      ExtractedQuote,
      | "rent"
      | "area"
      | "transfer"
      | "depositMonths"
      | "prepaidMonths"
      | "property"
    >;
    label: string;
    unit: string;
  }[] = [
    { key: "rent", label: "每月租金", unit: "元" },
    { key: "area", label: "铺面面积", unit: "㎡" },
    { key: "transfer", label: "转让费", unit: "元" },
    { key: "property", label: "物业费/月", unit: "元" },
    { key: "depositMonths", label: "押金", unit: "月" },
    { key: "prepaidMonths", label: "预付", unit: "月" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative inline-flex items-center gap-1.5 min-h-[42px] md:min-h-[36px] px-3.5 rounded-xl bg-[#f4f7f2] hover:bg-[#e8f0e6] text-xs font-semibold text-[#1e271e] cursor-pointer">
          <Upload size={14} className="text-[#2c5b40]" />
          <span>传门头 / 招租照</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="absolute inset-0 opacity-0 cursor-pointer"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (
                photos.length + files.length > 3 ||
                files.some(
                  (f) =>
                    !["image/jpeg", "image/png", "image/webp"].includes(
                      f.type,
                    ) || f.size > 10 * 1024 * 1024,
                )
              ) {
                setPhotoStatus("最多3张 JPG/PNG/WebP，每张不超过10MB。");
                e.target.value = "";
                return;
              }
              onPhotos([
                ...photos,
                ...files.map((f) => ({
                  url: URL.createObjectURL(f),
                  name: f.name,
                })),
              ]);
              setPhotoStatus(
                "照片已添加，仅在本页预览。暂不自动识字，请将报价文字贴到下方。",
              );
              e.target.value = "";
            }}
          />
        </label>


      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo) => (
            <figure key={photo.url} className="relative m-0">
              <Image
                src={photo.url}
                alt={photo.name}
                width={240}
                height={160}
                unoptimized
                className="w-full h-20 object-cover rounded-xl"
              />
              <button
                type="button"
                aria-label={`移除照片${photo.name}`}
                onClick={() => {
                  URL.revokeObjectURL(photo.url);
                  onPhotos(photos.filter((p) => p.url !== photo.url));
                }}
                className="absolute top-1 right-1 min-h-[28px] min-w-[28px] rounded-full bg-white/95 shadow inline-flex items-center justify-center"
              >
                <X size={13} />
              </button>
            </figure>
          ))}
        </div>
      )}

      {photoStatus && <p className="text-xs text-[#2c5b40]">{photoStatus}</p>}

      <textarea
        aria-label="粘贴房东或中介发来的报价文字"
        value={rawText}
        maxLength={2000}
        rows={3}
        onChange={(e) => {
          setOverrides({});
          setRawText(e.target.value);
        }}
        placeholder="贴入房东/中介报价文字，提取数字后核对、填入账本"
        className="w-full p-3 rounded-xl bg-[#f4f6f2] text-base md:text-sm text-[#1e271e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2c5b40]/30"
      />
      <p className="text-xs text-[#697568]">
        按文字规则提取，不代表核实了报价或经营条件。
      </p>

      {hasExtracted && (
        <section className="rounded-2xl bg-[#f4f7f2] p-3.5 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            {extractedRows.map((row) => (
              <NumberField
                key={row.key}
                label={row.label}
                unit={row.unit}
                value={merged[row.key]}
                optional
                compact
                source={merged[row.key] === null ? undefined : "quote"}
                min={row.key === "area" ? 0.1 : 0}
                max={row.key.includes("Months") ? 36 : 1e9}
                onChange={(value) =>
                  setOverrides((old) => ({ ...old, [row.key]: value }))
                }
              />
            ))}
          </div>

          <button
            type="button"
            onClick={applyToLedger}
            className="w-full min-h-[44px] rounded-xl bg-[#2c5b40] hover:bg-[#224832] text-white text-xs font-semibold transition-colors"
          >
            确认填入「算账」
          </button>
        </section>
      )}

      <div className="border-t border-[#eaeee8] pt-2">
        <button
          type="button"
          aria-expanded={showWalkCount}
          onClick={() => setShowWalkCount((v) => !v)}
          className="w-full min-h-[42px] flex items-center justify-between text-xs text-[#5a655a]"
        >
          <span>
            顺手记踩点人数
            {site.observation ? `（进店 ${site.observation.entering} 人）` : ""}
          </span>
          <ChevronDown
            size={15}
            className={`transition-transform ${
              showWalkCount ? "rotate-180" : ""
            }`}
          />
        </button>

        {showWalkCount && (
          <form
            className="pt-2 flex flex-col gap-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              const nums = [passing, entering, buying].map(Number);
              if (
                !period.trim() ||
                [passing, entering, buying].some((v) => !v.trim()) ||
                nums.some((n) => !Number.isSafeInteger(n) || n < 0) ||
                nums[1] > nums[0] ||
                nums[2] > nums[1]
              ) {
                setObsStatus("请填写时段和人数，满足 成交 ≤ 进店 ≤ 经过。");
                return;
              }
              onObservation({
                period: period.trim(),
                passing: nums[0],
                entering: nums[1],
                buying: nums[2],
              });
              setObsStatus("已记录（不改试算单量）。");
            }}
          >
            <input
              value={period}
              maxLength={100}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="时段，如：周六 14:00–14:30"
              className="min-h-[40px] px-3 rounded-xl bg-[#f4f6f2] text-sm focus:bg-white focus:outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["经过", passing, setPassing],
                  ["进店", entering, setEntering],
                  ["成交", buying, setBuying],
                ] as const
              ).map(([lbl, val, setter]) => (
                <label key={lbl} className="text-xs text-[#697568]">
                  <span>{lbl}</span>
                  <input
                    inputMode="numeric"
                    value={val}
                    onChange={(e) => setter(e.target.value)}
                    className="mt-1 w-full min-h-[40px] px-2.5 rounded-xl bg-[#f4f6f2] text-sm text-[#1e271e] tabular-nums focus:bg-white focus:outline-none"
                  />
                </label>
              ))}
            </div>
            <button
              type="submit"
              className="min-h-[38px] px-3.5 rounded-xl bg-[#f4f7f2] text-xs font-semibold text-[#1e271e] self-start"
            >
              保存踩点
            </button>
            {obsStatus && <p className="text-xs text-[#2c5b40]">{obsStatus}</p>}
          </form>
        )}
      </div>
    </div>
  );
};

export const AskShopPanel: React.FC<{
  site: SiteRecord;
  onToggleChecklist: (itemId: string, nextStatus: ChecklistStatus) => void;
  onLease: (lease: string) => void;
  onPlace: (place: PlaceItem) => void;
}> = ({ site, onToggleChecklist, onLease, onPlace }) => {
  const [copied, setCopied] = useState(false);
  const [showContacts, setShowContacts] = useState(false);

  const items = ASK_CHECKLIST_TEMPLATES.map((tpl) => ({
    ...tpl,
    status: site.checklist[tpl.id] ?? "todo",
  }));

  const generatedMessage = useMemo(() => {
    const askLines = items
      .filter((i) => i.status !== "verified")
      .map((i, idx) => `${idx + 1}. ${i.askPrompt}`);
    if (!askLines.length) {
      return "清单已全部标记为已核实，可以继续记录对方回复和待补充的条款。";
    }
    return `你好，我看中了${site.address}这套做${site.business}，想核实几项细节：\n${askLines.join(
      "\n",
    )}`;
  }, [items, site.address, site.business]);

  const cycleStatus = (curr: ChecklistStatus): ChecklistStatus =>
    curr === "todo" ? "verified" : curr === "verified" ? "risk" : "todo";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedMessage);
      setCopied(true);
    } catch {
      setCopied(false);
      return;
    }
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="divide-y divide-[#eaeee8]">
        {items.map((item) => {
          const isDone = item.status === "verified";
          const isRisk = item.status === "risk";
          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onToggleChecklist(item.id, cycleStatus(item.status))
              }
              className="w-full min-h-[44px] py-2 flex items-center justify-between gap-2 text-left hover:bg-[#f4f7f2]/60 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {isDone ? (
                  <CheckCircle2 size={16} className="text-[#2c5b40] shrink-0" />
                ) : isRisk ? (
                  <AlertTriangle
                    size={16}
                    className="text-[#b42318] shrink-0"
                  />
                ) : (
                  <Circle size={16} className="text-[#a3aea2] shrink-0" />
                )}
                <span
                  className={`text-xs font-medium truncate ${
                    isDone ? "line-through text-[#7b8779]" : "text-[#1e271e]"
                  }`}
                >
                  {item.label}
                </span>
              </div>

              <span
                className={`shrink-0 text-xs ${
                  isDone
                    ? "text-[#2c5b40]"
                    : isRisk
                      ? "text-[#b42318] font-medium"
                      : "text-[#697568]"
                }`}
              >
                {isDone ? "已核实" : isRisk ? "有疑虑" : "待问"}
              </span>
            </button>
          );
        })}
      </div>

      <section className="rounded-2xl bg-[#f4f7f2] p-3.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#1e271e]">
            直接发给房东/中介的话术
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[34px] px-3 rounded-lg bg-[#2c5b40] hover:bg-[#224832] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? "已复制" : "复制"}
          </button>
        </div>
        <pre className="whitespace-pre-wrap font-sans text-xs text-[#3b4e3b] leading-relaxed bg-white p-2.5 rounded-xl max-h-[112px] overflow-y-auto m-0">
          {generatedMessage}
        </pre>
      </section>

      <textarea
        aria-label="问完对方回复备注"
        value={site.lease}
        rows={2}
        maxLength={400}
        onChange={(e) => onLease(e.target.value)}
        placeholder="记下对方回复（如免租期、涨租、转租条件）"
        className="w-full p-2.5 rounded-xl bg-[#f4f6f2] text-sm focus:bg-white focus:outline-none"
      />

      <div className="border-t border-[#eaeee8] pt-1">
        <button
          type="button"
          aria-expanded={showContacts}
          onClick={() => setShowContacts((v) => !v)}
          className="w-full min-h-[40px] flex items-center justify-between text-xs text-[#2c5b40] font-medium"
        >
          <span>附近公开咨询处</span>
          <ChevronDown
            size={14}
            className={`transition-transform ${
              showContacts ? "rotate-180" : ""
            }`}
          />
        </button>
        {showContacts && (
          <PlaceList places={site.research?.contacts ?? []} onPlace={onPlace} />
        )}
      </div>
    </div>
  );
};
