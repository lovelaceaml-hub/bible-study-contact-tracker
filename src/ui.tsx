import type { CSSProperties } from 'react'

// Shared visual tokens + tiny presentational helpers, matching the v4 design.
export const C = {
  bg: '#FAF5EC',
  ink: '#3B342B',
  terracotta: '#C56A3D',
  terracottaDark: '#A4552F',
  green: '#4E9963',
  cream: '#F5EBDD',
  field: '#F1E9DC',
  muted: '#8A8072',
  mutedWarm: '#A4906F',
  line: '#EFE7D9',
  cardShadow: '0 1px 2px rgba(60,45,30,0.06)',
  dark: '#3F3A32',
} as const

export function selStyle(
  sel: boolean,
  danger = false,
): { bg: string; fg: string; border: string } {
  return {
    bg: sel ? (danger ? '#B05B4C' : C.terracotta) : '#fff',
    fg: sel ? '#fff' : C.ink,
    border: sel ? (danger ? '#B05B4C' : C.terracotta) : '#EAE0CF',
  }
}

export function Avatar({
  name,
  bg,
  size = 42,
  font = 16,
}: {
  name: string
  bg: string
  size?: number
  font?: number
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: bg,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: font,
        flexShrink: 0,
      }}
    >
      {name[0]}
    </div>
  )
}

export const sectionLabel: CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: C.mutedWarm,
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
}

export const cardBase: CSSProperties = {
  background: '#fff',
  borderRadius: 18,
  boxShadow: C.cardShadow,
}

export const h1: CSSProperties = { fontSize: 26, fontWeight: 800, paddingTop: 8 }

/** Pill day-badge used across lists. */
export function DayBadge({ label, bg, fg }: { label: string; bg: string; fg: string }) {
  return (
    <div
      style={{
        background: bg,
        color: fg,
        fontSize: 12,
        fontWeight: 800,
        borderRadius: 999,
        padding: '4px 10px',
        flexShrink: 0,
      }}
    >
      {label}
    </div>
  )
}
