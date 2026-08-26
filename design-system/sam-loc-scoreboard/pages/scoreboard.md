# Scoreboard Page Overrides

Extends MASTER.md for the main game screen.

## Dark Theme Adaptation

| Token | Value | Usage |
|-------|-------|-------|
| Background | `#0b0b0f` | App canvas |
| Surface | `#141418` | Cards, panels |
| Surface Elevated | `#1c1c24` | Inputs, menus |
| Border | `rgba(255,255,255,0.06)` | Card borders |
| Text Primary | `#fafafa` | Headings, scores |
| Text Muted | `#71717a` | Labels, subtitles |
| Emerald | `#34d399` | Leader, positive scores |
| Blue | `#3b82f6` | Primary actions |
| Gold | `#ca8a04` | Rank #1 accent, premium highlight |
| Amber | `#f59e0b` | Special presets |
| Rose | `#f43f5e` | Negative, reset, last place |

## Layout Pattern

- Horizontal scroll scoreboard (mobile) → 5-column grid (desktop)
- Bento-style preset action cards (3-up)
- Sticky bottom CTA bar on mobile
- Compact header with settings menu

## Icons

Lucide only — no emoji in UI. Suit icons: Spade, Heart, Diamond, Club.

## Motion

- Score change: 200ms pop
- Leader glow: subtle 2.5s pulse
- Card enter: 220ms ease-out
- Respect `prefers-reduced-motion`

## Anti-patterns (avoid)

- Neon/casino aesthetic
- CRT scanlines, heavy glassmorphism
- Emoji as icons
- Dashboard-style dense tables
