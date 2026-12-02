import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("skill keeps the fixed question order and safety boundary", async () => {
  const skill = await readFile(
    new URL("../skills/sitescout/SKILL.md", import.meta.url),
    "utf8",
  );
  assert.match(skill, /真实月租 → 套内面积 → 客单价\/毛利率 → 预期日单量/);
  assert.match(skill, /不得把 POI 数量换算成客流、销量或收入/);
  assert.match(skill, /没有真实月租时必须输出“先核实”/);
});

test("skill allows implicit invocation", async () => {
  const config = await readFile(
    new URL("../skills/sitescout/agents/openai.yaml", import.meta.url),
    "utf8",
  );
  assert.match(config, /allow_implicit_invocation: true/);
  assert.match(config, /\$sitescout/);
});
