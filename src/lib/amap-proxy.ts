const CUSTOM_STYLE_PATH = ["v4", "map", "styles"];

function isCustomStylePath(parts: string[]) {
  return CUSTOM_STYLE_PATH.every((part, index) => parts[index] === part);
}

function safePath(parts: string[]) {
  if (
    !parts.length ||
    parts.some(
      (part) => !part || part === "." || part === ".." || part.length > 160,
    )
  ) {
    throw new Error("INVALID_PROXY_PATH");
  }
  return parts.map((part) => encodeURIComponent(part)).join("/");
}

export function buildAmapProxyTarget(
  requestUrl: string,
  path: string[],
  securityCode: string,
) {
  if (!securityCode) throw new Error("NOT_CONFIGURED");
  const incoming = new URL(requestUrl);
  const target = new URL(
    isCustomStylePath(path)
      ? "https://webapi.amap.com/"
      : "https://restapi.amap.com/",
  );
  target.pathname = safePath(path);
  for (const [key, value] of incoming.searchParams) {
    if (key !== "jscode") target.searchParams.append(key, value);
  }
  target.searchParams.set("jscode", securityCode);
  return target;
}

export function isSameOriginMapRequest(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "same-origin") return true;
  const origin = request.headers.get("origin");
  if (origin) return origin === requestOrigin;
  const referer = request.headers.get("referer");
  if (!referer) return false;
  try {
    return new URL(referer).origin === requestOrigin;
  } catch {
    return false;
  }
}
