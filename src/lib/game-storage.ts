import { validateShopIdentity } from "./game-opening.ts";
import { parseSave } from "./storage.ts";
import type { GameSaveData, MonthStage } from "../types/game.ts";

export const GAME_SAVE_KEY = "sitescout.game.v2";

export function parseGameSave(raw: string): GameSaveData | null {
  try {
    if (raw.length > 200000) return null;
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;
    const save = data as GameSaveData;
    if (save.version !== 2 || !["playing", "review"].includes(save.phase) || !validateShopIdentity(save.identity)) return null;
    const monthStage: MonthStage = save.monthStage ?? "plan";
    if (!["plan", "result"].includes(monthStage) || (monthStage === "result" && save.run?.months?.length === 0)) return null;
    const checked = parseSave(JSON.stringify({
      version: 1,
      phase: save.phase,
      run: save.run,
      baseline: save.baseline,
    }));
    if (!checked) return null;
    return { version: 2, phase: save.phase, identity: save.identity, run: checked.run, baseline: checked.baseline, monthStage };
  } catch {
    return null;
  }
}
