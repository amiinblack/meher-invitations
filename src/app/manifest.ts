import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/brand";

/** Web manifest (§9.9): installed launch opens the gate / admin session. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Meher Invitations`,
    short_name: SITE_NAME,
    description:
      "Personal meher invitations with two scans: welcomed by name at the door, paid sooryo secure. No one leaves until paid.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#07331d",
    background_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
