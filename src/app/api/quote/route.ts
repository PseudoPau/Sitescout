import { apiError, readJson, sameOrigin } from "@/lib/api";
import { parseQuoteText } from "@/lib/quote";

export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json({ error: "请求来源不匹配" }, { status: 403 });
  try {
    const body = (await readJson(request, 8192)) as { text?: unknown };
    if (!body || typeof body.text !== "string" || body.text.length > 2000)
      throw new Error("INVALID_BODY");
    return Response.json(
      {
        result: parseQuoteText(body.text),
        method: "text-rules",
        version: "2026-12-02",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
