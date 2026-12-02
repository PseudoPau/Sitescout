export async function readJson(
  request: Request,
  limit = 8192,
): Promise<unknown> {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new Error("UNSUPPORTED_MEDIA");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("INVALID_BODY");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error("TOO_LARGE");
    }
    chunks.push(chunk.value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site") return false;
  if (!origin) return !site || site === "same-origin" || site === "none";
  try {
    const url = new URL(request.url),
      incoming = new URL(origin);
    const host = request.headers.get("host") ?? url.host;
    const local = ["localhost", "127.0.0.1", "[::1]"];
    return (
      incoming.origin === url.origin ||
      incoming.host === host ||
      (local.includes(url.hostname) &&
        local.includes(incoming.hostname) &&
        incoming.port === url.port)
    );
  } catch {
    return false;
  }
}
export function apiError(error: unknown): Response {
  const code = error instanceof Error ? error.message : "";
  const status =
    code === "UNSUPPORTED_MEDIA" ? 415 : code === "TOO_LARGE" ? 413 : 400;
  return Response.json(
    {
      error:
        status === 413
          ? "提交内容过长"
          : status === 415
            ? "请提交 JSON 信息"
            : "输入信息格式不正确",
    },
    { status },
  );
}
