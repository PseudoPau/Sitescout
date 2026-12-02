"use client";

import React, { useId, useState } from "react";
import type { ValueSource } from "@/features/shop/types/sitescout";

interface NumberFieldProps {
  label: string;
  value: number | null;
  unit?: string;
  min?: number;
  max?: number;
  integer?: boolean;
  source?: ValueSource;
  reference?: boolean;
  optional?: boolean;
  compact?: boolean;
  onChange: (value: number | null) => void;
}

export const NumberField: React.FC<NumberFieldProps> = ({
  label,
  value,
  unit,
  min = 0,
  max = 1e9,
  integer = false,
  source,
  reference = false,
  optional = false,
  compact = false,
  onChange,
}) => {
  const id = useId();
  const [draft, setDraft] = useState(value === null ? "" : String(value));
  const [lastProp, setLastProp] = useState(value);

  if (lastProp !== value) {
    setLastProp(value);
    setDraft(value === null ? "" : String(value));
  }

  const effectiveSource: ValueSource | "optional" | undefined =
    source ?? (reference ? "reference" : optional ? "optional" : undefined);

  const parsed = Number(draft);
  const isValid =
    (optional && draft.trim() === "") ||
    (draft.trim() !== "" &&
      Number.isFinite(parsed) &&
      parsed >= min &&
      parsed <= max &&
      (!integer || Number.isInteger(parsed)));

  return (
    <label htmlFor={id} className="block min-w-0">
      <span className="flex items-center justify-between gap-1.5 text-xs text-[#5a655a] mb-1">
        <span className="truncate font-medium text-[#3b463b]">{label}</span>
        {effectiveSource === "reference" && (
          <span className="shrink-0 text-xs text-[#7b8779]">参考</span>
        )}
        {effectiveSource === "quote" && (
          <span className="shrink-0 text-xs font-medium text-[#2c5b40]">
            报价
          </span>
        )}
        {effectiveSource === "optional" && (
          <span className="shrink-0 text-xs text-[#7b8779]">选填</span>
        )}
      </span>

      <span
        className={`flex items-center rounded-xl transition-colors ${
          !isValid
            ? "bg-[#fef3f2] ring-1 ring-[#b42318]"
            : effectiveSource === "quote"
              ? "bg-[#eef5ef] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2c5b40]/30"
              : "bg-[#f3f3ee] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2c5b40]/30"
        }`}
      >
        <input
          id={id}
          inputMode={integer ? "numeric" : "decimal"}
          value={draft}
          aria-invalid={!isValid}
          aria-describedby={isValid ? undefined : `${id}-error`}
          placeholder={optional ? "选填" : undefined}
          onChange={(e) => {
            const nextText = e.target.value;
            setDraft(nextText);
            if (!nextText.trim()) {
              if (optional) onChange(null);
              return;
            }
            const nextNum = Number(nextText);
            if (
              Number.isFinite(nextNum) &&
              nextNum >= min &&
              nextNum <= max &&
              (!integer || Number.isInteger(nextNum))
            ) {
              onChange(nextNum);
            }
          }}
          className={`w-full min-w-0 bg-transparent border-0 px-3 text-[#1e271e] font-semibold tabular-nums placeholder:text-sm placeholder:font-normal focus:outline-none ${
            compact
              ? "min-h-[40px] md:min-h-[36px] text-base md:text-sm"
              : "min-h-[44px] md:min-h-[40px] text-base md:text-sm"
          }`}
        />
        {unit && (
          <span className="pr-3 text-xs text-[#697568] whitespace-nowrap select-none">
            {unit}
          </span>
        )}
      </span>

      {!isValid && (
        <span
          id={`${id}-error`}
          className="block mt-1 text-xs text-[#b42318] leading-snug"
        >
          请输入{integer ? "整数" : "数字"}
        </span>
      )}
    </label>
  );
};
