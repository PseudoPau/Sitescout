import test from "node:test";
import assert from "node:assert/strict";
import { loadCandidates, removeCandidate, saveCandidate, type SavedCandidate } from "../src/lib/candidates.ts";
import { evaluateSite } from "../skills/sitescout/scripts/engine.ts";

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

function candidate(id: string): SavedCandidate {
  const input = { location: `测试地址 ${id}`, businessType: "咖啡" };
  return { id, savedAt: new Date(0).toISOString(), name: `铺位 ${id}`, input, result: evaluateSite(input) };
}

test("candidate storage keeps at most two and restores them", () => {
  const storage = new MemoryStorage();
  saveCandidate(storage, candidate("a"));
  saveCandidate(storage, candidate("b"));
  const saved = saveCandidate(storage, candidate("c"));
  assert.deepEqual(saved.map((item) => item.id), ["c", "b"]);
  assert.deepEqual(loadCandidates(storage).map((item) => item.id), ["c", "b"]);
});

test("candidate can be removed and malformed storage degrades to empty", () => {
  const storage = new MemoryStorage();
  saveCandidate(storage, candidate("a"));
  assert.equal(removeCandidate(storage, "a").length, 0);
  storage.setItem("sitescout:candidates:v1", "not-json");
  assert.deepEqual(loadCandidates(storage), []);
});
