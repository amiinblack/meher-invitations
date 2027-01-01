import { llmsFullTxt } from "@/lib/llms";

/** /llms-full.txt (§10.6): generated from the same copy source as the pages. */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullTxt(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
