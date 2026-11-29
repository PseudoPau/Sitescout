import type { EvaluationInput, EvaluationResult } from "@/lib/evaluation";

export const CANDIDATE_STORAGE_KEY = "sitescout:candidates:v1";
export const MAX_CANDIDATES = 2;

export interface SavedCandidate {
  id: string;
  savedAt: string;
  name: string;
  input: EvaluationInput;
  result: EvaluationResult;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function isCandidate(value: unknown): value is SavedCandidate {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SavedCandidate>;
  return Boolean(item.id && item.name && item.input && item.result);
}

export function loadCandidates(storage: StorageLike): SavedCandidate[] {
  try {
    const raw = storage.getItem(CANDIDATE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCandidate).slice(0, MAX_CANDIDATES) : [];
  } catch {
    return [];
  }
}

export function saveCandidate(storage: StorageLike, candidate: SavedCandidate): SavedCandidate[] {
  const current = loadCandidates(storage).filter((item) => item.id !== candidate.id);
  const next = [candidate, ...current].slice(0, MAX_CANDIDATES);
  storage.setItem(CANDIDATE_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function removeCandidate(storage: StorageLike, id: string): SavedCandidate[] {
  const next = loadCandidates(storage).filter((item) => item.id !== id);
  storage.setItem(CANDIDATE_STORAGE_KEY, JSON.stringify(next));
  return next;
}
