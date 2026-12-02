import { readFile } from "node:fs/promises";
import { stdin } from "node:process";
import {
  evaluateSite,
  EvaluationError,
  type EvaluationInput,
} from "./engine.ts";

async function readInput(): Promise<string> {
  const path = process.argv[2];
  if (path) return readFile(path, "utf8");

  const chunks: Buffer[] = [];
  for await (const chunk of stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

try {
  const raw = await readInput();
  if (!raw.trim())
    throw new EvaluationError(
      "invalid_input",
      "请通过文件参数或 stdin 提供 JSON。",
    );
  const input = JSON.parse(raw) as EvaluationInput;
  process.stdout.write(`${JSON.stringify(evaluateSite(input), null, 2)}\n`);
} catch (error) {
  const payload =
    error instanceof EvaluationError
      ? { error: error.code, message: error.message }
      : {
          error: "invalid_json",
          message: error instanceof Error ? error.message : "无法读取输入",
        };
  process.stderr.write(`${JSON.stringify(payload)}\n`);
  process.exitCode = 1;
}
