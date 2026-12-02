"use client";

import React, { useState } from "react";
import { MapPin, X } from "lucide-react";
import type {
  IndustryFamilyId,
  LocationDraft,
} from "@/features/shop/types/sitescout";
import {
  INDUSTRY_PRESETS,
  inferIndustryFamily,
} from "@/features/shop/lib/engine";

interface LocationDraftModalProps {
  draft: LocationDraft;
  hasSites: boolean;
  isMobile: boolean;
  onChange: (next: LocationDraft) => void;
  onCancel: () => void;
  onConfirm: () => { error?: string } | void;
}

export const LocationDraftModal: React.FC<LocationDraftModalProps> = ({
  draft,
  hasSites,
  isMobile,
  onChange,
  onCancel,
  onConfirm,
}) => {
  const [error, setError] = useState("");
  const inferred = inferIndustryFamily(draft.business);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onConfirm();
    if (res && res.error) {
      setError(res.error);
    } else {
      setError("");
    }
  };

  const content = (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            id="draft-title"
            className="text-base font-semibold text-[#1e271e] tracking-tight"
          >
            {draft.movingId ? "移到这个位置？" : "确认选址与想开的店"}
          </h2>
          <p className="text-xs text-[#5a655a] mt-0.5 flex items-center gap-1 break-words">
            <MapPin size={13} className="shrink-0 text-[#2c5b40]" />
            <span>{draft.address}</span>
          </p>
          {draft.point && (
            <p className="text-xs text-[#5a655a] font-mono-num mt-0.5 pl-4">
              {draft.point.lng.toFixed(5)}, {draft.point.lat.toFixed(5)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="取消本次选点"
          className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-[#5a655a] hover:bg-[#f4f7f2] hover:text-[#1e271e]"
        >
          <X size={18} />
        </button>
      </div>

      {!draft.movingId && (
        <>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#1e271e]">
            <span>想开什么店？</span>
            <input
              autoFocus
              value={draft.business}
              maxLength={60}
              placeholder="输入具体的店，例如咖啡店、烘焙坊、花店"
              onChange={(e) => {
                setError("");
                onChange({ ...draft, business: e.target.value, family: "" });
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#dce3d9] bg-white text-base md:text-sm text-[#1e271e] focus:outline-none focus:ring-2 focus:ring-[#2c5b40]/30 focus:border-[#2c5b40]"
            />
          </label>

          {!inferred && draft.business.trim().length > 0 && (
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#1e271e]">
              <span>先用哪类成本作参考？</span>
              <select
                value={draft.family}
                onChange={(e) => {
                  setError("");
                  onChange({
                    ...draft,
                    family: e.target.value as IndustryFamilyId | "",
                  });
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#dce3d9] bg-white text-base md:text-sm text-[#1e271e] focus:outline-none focus:ring-2 focus:ring-[#2c5b40]/30 focus:border-[#2c5b40]"
              >
                <option value="">选择成本类别</option>
                {Object.values(INDUSTRY_PRESETS).map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {hasSites && (
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <label className="flex flex-col gap-1 text-xs font-medium text-[#1e271e]">
                <span>每月租金（选填）</span>
                <input
                  inputMode="decimal"
                  value={draft.rent}
                  placeholder="元；不填用参考值"
                  onChange={(e) => onChange({ ...draft, rent: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#dce3d9] bg-white text-base md:text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2c5b40]/30 focus:border-[#2c5b40]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-[#1e271e]">
                <span>面积（选填）</span>
                <input
                  inputMode="decimal"
                  value={draft.area}
                  placeholder="㎡；不填用参考值"
                  onChange={(e) => onChange({ ...draft, area: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#dce3d9] bg-white text-base md:text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2c5b40]/30 focus:border-[#2c5b40]"
                />
              </label>
            </div>
          )}
        </>
      )}

      {draft.movingId && (
        <p className="text-xs text-[#5a655a] leading-relaxed bg-[#f4f7f2] px-3 py-2.5 rounded-lg">
          租金与经营策略保持不变；周边将重新查询，原位置的照片与踩点记录清空。
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="text-xs text-[#8a5314] bg-[#fef6e7] px-3 py-2 rounded-lg leading-relaxed"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full min-h-[44px] rounded-xl bg-[#2c5b40] hover:bg-[#224832] text-white text-sm font-semibold transition-colors"
      >
        {draft.movingId ? "移到这里" : "算算这家店"}
      </button>
    </form>
  );

  if (isMobile) {
    return (
      <div className="absolute inset-0 z-40 flex items-end bg-black/25 backdrop-blur-[1px]">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="draft-title"
          className="w-full bg-white rounded-t-2xl border-t border-[#dce3d9] px-4 pt-2 pb-5 shadow-2xl max-h-[82%] overflow-y-auto"
        >
          <div className="w-10 h-1 rounded-full bg-[#cdd6ca] mx-auto mb-3" />
          {content}
        </div>
      </div>
    );
  }

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="draft-title"
      className="absolute left-5 top-[82px] w-[356px] max-h-[calc(100%-102px)] overflow-y-auto bg-white p-5 border border-[#dce3d9] rounded-2xl shadow-xl z-40"
    >
      {content}
    </section>
  );
};
