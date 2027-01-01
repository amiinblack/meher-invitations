import { assetResponse } from "@/lib/asset-data";
export const runtime = "nodejs";
export function GET() { return assetResponse("icon-192.png"); }
