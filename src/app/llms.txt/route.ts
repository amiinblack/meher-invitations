import { llmsTxt } from "@/lib/llms";

/** /llms.txt (§10.6): public pages only, canonical casuumad.com URLs. */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsTxt(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
