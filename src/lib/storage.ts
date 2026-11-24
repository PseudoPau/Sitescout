import type { Run, SaveData } from "../types/simulation";
import { settleMonth, validateDecision, validateSetup } from "./simulation.ts";

import { demandFromTraffic, validateConditions } from "./conditions.ts";

export const SAVE_KEY = "sitescout.simulation.v1";

function validRun(value: unknown): value is Run {
  if (!value || typeof value !== "object") return false;
  const run = value as Run;
  try {
    if (typeof run.id !== "string" || !Number.isInteger(run.seed) || run.seed < 0 || run.seed > 100000
      || typeof run.startedAt !== "string" || !Array.isArray(run.months) || run.months.length > 12
      || validateSetup(run.setup).length > 0 || !validateDecision(run.decision)
      || !["live", "demo", "manual"].includes(run.research?.mode) || typeof run.research.point?.name !== "string"
      || (run.research.mode==="manual"
        ? run.research.point.lng!==null || run.research.point.lat!==null
        : !Number.isFinite(run.research.point?.lng) || !Number.isFinite(run.research.point?.lat))
      || !Array.isArray(run.research.evidence) || !Array.isArray(run.research.suggestions)
      || run.research.point.name.length > 300
      || run.research.suggestions.some(item => typeof item !== "string" || item.length > 2000)
      || run.research.evidence.some(item => !item || typeof item.title !== "string"
        || typeof item.detail !== "string" || typeof item.source !== "string"
        || !["fact", "gap", "demo", "user"].includes(item.kind) || typeof item.url !== "string"
        || (item.url !== "" && !item.url.startsWith("https://")))) return false;
    if(run.conditions){
      if(validateConditions(run.conditions,run.research).length) return false;
      if(run.conditions.demandMethod==="traffic" && run.setup.dailyDemand!==demandFromTraffic(run.conditions.dailyFootfall!,run.conditions.conversionRate)) return false;
    }
    // 重算每期，避免损坏存档伪造现金或绕过提前结束。
    let checked: Run = { ...run, months: [] };
    for (const month of run.months) {
      if (!validateDecision(month.decision)) return false;
      checked = settleMonth(checked, month.decision);
      const actual = checked.months.at(-1);
      if (JSON.stringify(actual) !== JSON.stringify(month)) return false;
    }
    return true;
  } catch { return false; }
}

export function parseSave(raw: string): SaveData | null {
  try {
    if (raw.length > 200000) return null;
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;
    const save = data as SaveData;
    if (save.version !== 1 || !["playing", "review"].includes(save.phase) || !validRun(save.run)
      || (save.baseline !== null && !validRun(save.baseline))) return null;
    return save;
  } catch { return null; }
}
