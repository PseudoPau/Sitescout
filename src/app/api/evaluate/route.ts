import {
  calculateOperatingPlan,
  type OperatingPlan,
} from "../../../../skills/sitescout/scripts/engine.ts";
import { apiError, readJson, sameOrigin } from "@/lib/api";

export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json({ error: "请求来源不匹配" }, { status: 403 });
  try {
    const plan = await readJson(request);
    const result = calculateOperatingPlan(plan as OperatingPlan);
    return Response.json(
      { result, modelVersion: "2026-12-01", kind: "conditional-calculation" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
