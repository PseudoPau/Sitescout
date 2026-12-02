import { buildAmapProxyTarget, isSameOriginMapRequest } from "@/lib/amap-proxy";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, context: Context) {
  if (!isSameOriginMapRequest(request)) {
    return Response.json(
      { error: "FORBIDDEN" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const { path } = await context.params;
    const target = buildAmapProxyTarget(
      request.url,
      path,
      process.env.AMAP_JS_SECURITY_CODE ?? "",
    );
    const upstream = await fetch(target, {
      headers: { Accept: request.headers.get("accept") ?? "*/*" },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/octet-stream",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PROXY_ERROR";
    const status =
      message === "NOT_CONFIGURED"
        ? 503
        : message === "INVALID_PROXY_PATH"
          ? 400
          : 502;
    return Response.json(
      { error: message },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
