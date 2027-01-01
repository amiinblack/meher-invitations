import { assetResponse } from "@/lib/asset-data";
export const runtime = "nodejs";
export function GET(_req: Request, { params }: { params: { file: string } }) {
  return assetResponse(params.file);
}
