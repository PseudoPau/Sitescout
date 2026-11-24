import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json({
    mapEnabled: Boolean(process.env.AMAP_JS_KEY),
    researchEnabled: Boolean(process.env.AMAP_WEB_SERVICE_KEY),
    mapKey: process.env.AMAP_JS_KEY ?? "",
    securityCode: process.env.AMAP_JS_SECURITY_CODE ?? "",
  }, { headers: { "Cache-Control": "no-store" } });
}
