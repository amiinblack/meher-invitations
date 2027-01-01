"use client";

/** CSS/SVG invitation artwork — arch, roses, gold trim. No external images.
    Variants match the original design cards: Maroon, Ivory Gold, Blush Rose, Midnight. */

export type ArtVariant = "maroon" | "ivory" | "blush" | "midnight" | "emerald";

const PALETTES: Record<ArtVariant, { bg1: string; bg2: string; arch: string; archLine: string; rose: string; roseDeep: string; leaf: string; glow: string }> = {
  maroon:   { bg1: "#8a1c30", bg2: "#4a0a18", arch: "#f7ecd7", archLine: "#c9a227", rose: "#c94f63", roseDeep: "#8a1c30", leaf: "#2e6b46", glow: "#e8d9a8" },
  ivory:    { bg1: "#fbf3df", bg2: "#efdfba", arch: "#fffaf0", archLine: "#c9a227", rose: "#d9a441", roseDeep: "#b07f1e", leaf: "#7a9a6d", glow: "#ffffff" },
  blush:    { bg1: "#f6d9dc", bg2: "#e8aeb8", arch: "#fff5f5", archLine: "#c98a94", rose: "#d96b7d", roseDeep: "#a83a4e", leaf: "#6d8f71", glow: "#ffffff" },
  midnight: { bg1: "#1b2a4a", bg2: "#0a1226", arch: "#16233f", archLine: "#c9a227", rose: "#8fa8d8", roseDeep: "#4a639c", leaf: "#3d5a4c", glow: "#e8d9a8" },
  emerald:  { bg1: "#0e7a44", bg2: "#07331d", arch: "#e6f4ec", archLine: "#c9a227", rose: "#e3b7c2", roseDeep: "#b96a7f", leaf: "#0b6b3a", glow: "#e8d9a8" },
};

/** Rose/leaf/star/sparkle shapes are defined ONCE in <defs> and
 *  instantiated with <use> — the arch artwork is inline SVG on the
 *  homepage, and repeating every petal per rose made it ~18 KB of
 *  HTML (§10.9 weight reduction; same artwork, far fewer bytes). */
function RoseDef({ id, p }: { id: string; p: (typeof PALETTES)[ArtVariant] }) {
  const petals = [0, 60, 120, 180, 240, 300];
  return (
    <g id={id}>
      {petals.map((a) => (
        <ellipse key={a} cx="0" cy="-13" rx="10" ry="15" fill={p.rose} opacity="0.92" transform={`rotate(${a})`} />
      ))}
      {petals.map((a) => (
        <ellipse key={`i${a}`} cx="0" cy="-7" rx="6" ry="9" fill={p.roseDeep} opacity="0.85" transform={`rotate(${a + 30})`} />
      ))}
      <circle r="6.5" fill={p.roseDeep} />
      <path d="M-4 0a4 4 0 1 1 4 4a3 3 0 1 1-3-3" fill="none" stroke={p.glow} strokeWidth="1.4" opacity="0.8" />
    </g>
  );
}

function LeafDef({ id, fill }: { id: string; fill: string }) {
  return (
    <g id={id}>
      <path d="M0 0C14-16 30-18 44-10C34 6 16 12 0 0Z" fill={fill} opacity="0.9" />
      <path d="M2-1C14-6 28-8 42-10" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.6" />
    </g>
  );
}

export function ArchArtwork({ variant = "maroon", className }: { variant?: ArtVariant; className?: string }) {
  const p = PALETTES[variant];
  const gid = `art-${variant}`;
  return (
    <svg className={className} viewBox="0 0 400 510" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Invitation artwork">
      <defs>
        <linearGradient id={`${gid}-bg`} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor={p.bg1} />
          <stop offset="1" stopColor={p.bg2} />
        </linearGradient>
        <radialGradient id={`${gid}-glow`} cx="0.5" cy="0.34" r="0.55">
          <stop offset="0" stopColor={p.glow} stopOpacity="0.55" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${gid}-arch`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.arch} />
          <stop offset="1" stopColor={p.arch} stopOpacity="0.82" />
        </linearGradient>
        <RoseDef id={`${gid}-rose`} p={p} />
        <LeafDef id={`${gid}-leaf`} fill={p.leaf} />
        <pattern id={`${gid}-stars`} width="80" height="94" x="12" y="9" patternUnits="userSpaceOnUse">
          <path d="M40 31l4.5 11.5L56 47l-11.5 4.5L40 63l-4.5-11.5L24 47l11.5-4.5z" fill="none" stroke={p.archLine} strokeOpacity="0.16" />
        </pattern>
        <path id={`${gid}-spark`} d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" opacity="0.9" />
      </defs>

      <rect width="400" height="510" fill={`url(#${gid}-bg)`} />
      <rect width="400" height="510" fill={`url(#${gid}-glow)`} />

      {/* subtle geometric star pattern */}
      <rect width="400" height="510" fill={`url(#${gid}-stars)`} />

      {/* layered arches */}
      <path d="M62 510V215a138 138 0 0 1 276 0v295Z" fill="none" stroke={p.archLine} strokeWidth="2.5" opacity="0.75" />
      <path d="M82 510V222a118 118 0 0 1 236 0v288Z" fill={`url(#${gid}-arch)`} opacity="0.96" />
      <path d="M82 510V222a118 118 0 0 1 236 0v288" fill="none" stroke={p.archLine} strokeWidth="3" />
      <path d="M100 510V230a100 100 0 0 1 200 0v280" fill="none" stroke={p.archLine} strokeWidth="1.4" opacity="0.65" />

      {/* hanging lanterns */}
      {[150, 200, 250].map((x, i) => (
        <g key={x}>
          <line x1={x} y1={i === 1 ? 118 : 142} x2={x} y2={i === 1 ? 168 : 188} stroke={p.archLine} strokeWidth="1.6" />
          <path d={`M${x - 11} ${i === 1 ? 184 : 204}h22l-4 26h-14z`} fill={p.archLine} opacity="0.92" />
          <circle cx={x} cy={i === 1 ? 197 : 217} r="5" fill={p.glow} />
          <circle cx={x} cy={i === 1 ? 197 : 217} r="13" fill={p.glow} opacity="0.28" />
        </g>
      ))}

      {/* rings at the arch crown */}
      <g fill="none" stroke={p.archLine} strokeWidth="4">
        <circle cx="184" cy="292" r="27" />
        <circle cx="218" cy="292" r="27" />
      </g>
      <path d="M218 252l9-13 9 13-9 10z" fill={p.archLine} />

      {/* roses + leaves, corners */}
      <use href={`#${gid}-leaf`} transform="translate(58 118) rotate(-38) scale(1.15)" />
      <use href={`#${gid}-leaf`} transform="translate(86 86) rotate(-8) scale(0.95)" />
      <use href={`#${gid}-rose`} transform="translate(66 96) scale(1.25)" />
      <use href={`#${gid}-rose`} transform="translate(112 66) scale(0.85)" />
      <use href={`#${gid}-rose`} transform="translate(42 150) scale(0.8)" />
      <use href={`#${gid}-leaf`} transform="translate(342 118) rotate(218) scale(1.15)" />
      <use href={`#${gid}-leaf`} transform="translate(314 86) rotate(188) scale(0.95)" />
      <use href={`#${gid}-rose`} transform="translate(334 96) scale(1.25)" />
      <use href={`#${gid}-rose`} transform="translate(288 66) scale(0.85)" />
      <use href={`#${gid}-rose`} transform="translate(358 150) scale(0.8)" />
      <use href={`#${gid}-leaf`} transform="translate(52 452) rotate(24) scale(1.05)" />
      <use href={`#${gid}-rose`} transform="translate(58 438)" />
      <use href={`#${gid}-leaf`} transform="translate(348 452) rotate(156) scale(1.05)" />
      <use href={`#${gid}-rose`} transform="translate(342 438)" />

      {/* gold sparkles */}
      <g fill={p.glow}>
        {[[128, 196], [272, 196], [104, 330], [296, 330], [200, 356]].map(([x, y]) => (
          <use key={`${x}-${y}`} href={`#${gid}-spark`} transform={`translate(${x} ${y})`} />
        ))}
      </g>
    </svg>
  );
}

/** Decorative QR-style pattern (illustration only — real scans live on the guest link). */
export function QrArt({ className }: { seed?: number; className?: string }) {
  // Illustration only — deliberately NOT a QR pattern, so nobody tries
  // to scan it. The real scans live on each guest's own invitation.
  return (
    <svg className={className} viewBox="0 0 99 99" role="img" aria-label="Scan illustration">
      <rect width="99" height="99" rx="14" fill="#f2f9f4" />
      <g fill="none" stroke="#0b6b3a" strokeWidth="4" strokeLinecap="round">
        <path d="M14 30V20a6 6 0 0 1 6-6h10" />
        <path d="M69 14h10a6 6 0 0 1 6 6v10" />
        <path d="M85 69v10a6 6 0 0 1-6 6H69" />
        <path d="M30 85H20a6 6 0 0 1-6-6V69" />
      </g>
      <path d="M49.5 22c10 0 18 8.6 18 20v24H31.5V42c0-11.4 8-20 18-20Z" fill="none" stroke="#c9a227" strokeWidth="3.5" />
      <path d="m40 50 6.5 6.5L60 42" fill="none" stroke="#0b6b3a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function RingsIcon({ size = 26 }: { size?: number }) {
  return (
    <svg className="ic" width={size} height={size} viewBox="0 0 24 24" strokeWidth="1.7" aria-hidden="true">
      <circle cx="9" cy="14.5" r="5.5" />
      <circle cx="15" cy="14.5" r="5.5" />
      <path d="M15 5.5 17 3l2 2.5-2 2.2z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const paths: Record<string, JSX.Element> = {
    check: <path d="M4 12.5 9.5 18 20 6.5" />,
    shield: <><path d="M12 3l7 2.5V11c0 4.6-3 7.7-7 9.5C8 18.7 5 15.6 5 11V5.5z" /><path d="m9 11.5 2.2 2.2L15.5 9.4" /></>,
    door: <><path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16" /><path d="M3 21h18" /><circle cx="13" cy="12" r="1" fill="currentColor" /></>,
    wallet: <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18" /><circle cx="16.5" cy="15" r="1.1" fill="currentColor" /></>,
    link: <><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 1 0-6.4-6.4l-1.5 1.5" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 1 0 6.4 6.4l1.5-1.5" /></>,
    pen: <><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z" /><path d="m13.5 6.5 3 3" /></>,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
    phone: <><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></>,
    heart: <path d="M12 20s-7-4.3-9.3-9A5.2 5.2 0 0 1 12 6.4 5.2 5.2 0 0 1 21.3 11C19 15.7 12 20 12 20z" />,
    scale: <><path d="M12 4v16M6 20h12" /><path d="M12 6 5.5 7.5M12 6l6.5 1.5" /><path d="M5.5 7.5 3 13a3.2 3.2 0 0 0 5 0zM18.5 7.5 16 13a3.2 3.2 0 0 0 5 0z" /></>,
    pin: <><path d="M12 21s-6.5-5.4-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.6 12 21 12 21z" /><circle cx="12" cy="10.5" r="2.3" /></>,
    scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path d="M4 12h16" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  };
  return (
    <svg className="ic" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {paths[name] || paths.check}
    </svg>
  );
}
