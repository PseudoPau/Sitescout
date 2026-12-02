"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { evaluatePlan } from "./engine";
import type { EvaluationResult, ShopPlan } from "../types/sitescout";

export const RequestContext = createContext<typeof fetch>(fetch);
export function useEvaluation(plan: ShopPlan): EvaluationResult {
  const request = useContext(RequestContext);
  const key = JSON.stringify(plan);
  const local = useMemo(() => evaluatePlan(JSON.parse(key)), [key]);
  const [server, setServer] = useState<{
    key: string;
    result: EvaluationResult;
  } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await request("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: key,
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(5000),
          ]),
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!controller.signal.aborted) setServer({ key, result: data.result });
      } catch {
        /* 网络失败保留同一内核的本地结果。 */
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, request]);
  return server?.key === key ? server.result : local;
}
