# Office IoT Dashboard — Design Reference

## Overview

A cyber-industrial real-time monitoring dashboard for a 3-room office environment. Built with a dark, high-contrast aesthetic inspired by industrial control panels and sci-fi UI systems. All data updates live via Socket.IO.

---

## Color Palette

| Token                | HSL Value            | Usage                                                   |
| -------------------- | -------------------- | ------------------------------------------------------- |
| `--background`       | `223 39% 7%`         | Page background (near-black navy)                       |
| `--foreground`       | `210 40% 95%`        | Primary text (near-white)                               |
| `--primary`          | `160 84% 39%`        | Emerald green — active states, neon accents, gauge fill |
| `--card`             | `244 40% 14%`        | Panel backgrounds                                       |
| `--muted`            | `244 35% 18%`        | Subtle backgrounds, inactive elements                   |
| `--muted-foreground` | `215 20% 70%`        | Secondary text, labels                                  |
| `--border`           | `244 30% 30%`        | Borders and dividers                                    |
| `--destructive`      | `348 83% 60%`        | Critical alerts, error states                           |
| `--warning`          | `38 92% 50%`         | After-hours alerts, mid-range gauge color               |
| Yellow (device)      | `rgba(250,204,21,*)` | Lightbulb icons when ON (tailwind yellow-400)           |

The background uses an animated `mesh-gradient` — four dark navy tones cycling across a 400% canvas at 20s speed.

---

## Typography

| Role                   | Font           | Details                                            |
| ---------------------- | -------------- | -------------------------------------------------- |
| UI labels, body        | Inter          | 400/500/600/700                                    |
| Numeric readouts, code | JetBrains Mono | 400/500/700, `tracking-widest` or `tracking-tight` |

Numbers displayed with `AnimatedNumber` — framer-motion spring animation (stiffness 50, damping 20) so values glide smoothly when updated.

---

## Layout

3-column, full-height grid (`grid-cols-12`):

```
[Col 3]         [Col 6]            [Col 3]
PowerGauge      Facility Map       Device Control
RoomSubMeters                      Alerts Panel
HistoryFeed
```

- Padding: `p-6`
- Column gaps: `gap-6`
- Fixed viewport height (`max-h-screen overflow-hidden`), inner panels scroll independently

---

## Components

### Header

- **Left**: "OFFICE OPS CENTER" in bold uppercase, `tracking-widest`, + animated green pulse dot beside "LIVE MONITORING ACTIVE" (JetBrains Mono, primary color)
- **Right**: Est. Daily kWh and Active Device count, separated by a vertical border

---

### PowerGauge

SVG circular gauge (radius 90, stroke-width 12):

- **Track**: `stroke-muted/30`
- **Fill arc**: rotated `-90deg`, `strokeDashoffset` calculated from percentage, rounded linecap, 1000ms CSS transition
- **Color thresholds**: green (primary) up to 60%, amber (warning) 60–85%, red (destructive) above 85%
- Center shows animated wattage + "TOTAL LOAD" label + "MAX XW" footnote
- Wrapped in a `bg-card/40 border border-border rounded-xl` card with a vertical gradient overlay

---

### RoomSubMeters

One row per room below the gauge:

- Room name + "X / Y ON" count on one line
- Horizontal progress bar (`bg-muted/50` track, `bg-primary/70` fill, 1000ms transition)
- Animated wattage readout on the right
- Width maps linearly: `powerW / 250 * 100%`

---

### HistoryFeed

Scrollable vertical timeline:

- Each event: colored dot (green if turned ON, muted if OFF) + vertical connector line between events (`:before` pseudo element)
- Shows device name, room, `FROM → TO` in uppercase
- Timestamp in HH:mm:ss (JetBrains Mono)
- Panel uses `ScrollArea` with a frosted header (`bg-card/60 backdrop-blur-md`)

---

### Facility Map (OfficeBlueprint)

Full-height center panel with a CSS grid overlay (subtle dot/line pattern via `linear-gradient`):

- 3 room cards in a row, `aspect-video` proportions
- **Unselected room**: `border-border/50 bg-black/40`, hover shows `border-primary/50`
- **Selected room**: `border-primary bg-primary/5 shadow-[0_0_30px_rgba(16,185,129,0.1)]`
- **Faded rooms** (when another is selected): `opacity-30 scale-95 grayscale`
- Active indicator: small pulsing green dot in top-right corner when any device is ON
- Fan icon: `Fan` from lucide-react, spins via `fan-spin-slow` (3s) or `fan-spin-fast` (1s) depending on count; styled with dashed circular border
- Light icon: `Lightbulb` from lucide-react; warm yellow glow via `drop-shadow` + blur overlay when ON
- Click a room to filter Device Control panel; click again or "Clear Selection" to reset

---

### DeviceStatusPanel

Grid of device toggle buttons (3 per row) grouped by room:

**Room header**: room name, live fan/light counts, animated total wattage

**Device button** (when ON):

- `bg-primary/5`, animated `neon-border` (pulsing green box-shadow)
- Fan icon spins with `fan-spin-slow`
- Light icon glows yellow with `drop-shadow`
- Green status dot in top-right corner

**Device button** (when OFF):

- `bg-muted/30 opacity-60`, hover restores opacity and shows `border-border/50`
- Icons are `text-muted-foreground`

Toggling calls `POST /api/devices/:id/toggle` via the generated `useToggleDevice` mutation.

---

### AlertsPanel

Below Device Control:

**No alerts state**: Dashed border card, centered Activity icon, "All Systems Nominal" message

**With alerts**:

- Section header in destructive color with `AlertTriangle` icon and count
- Each alert card:
  - Left color bar: red (critical) or amber (warning)
  - Background: `bg-destructive/10` or `bg-warning/10`
  - Critical alerts have `alert-pulse` animation (background fades in/out)
  - Shows alert type, human-readable message, relative timestamp ("X minutes ago"), location + device name

---

## Animations

| Name            | Keyframes                      | Usage                      |
| --------------- | ------------------------------ | -------------------------- |
| `mesh-gradient` | background-position 0%→100%→0% | Page background, 20s loop  |
| `spin-slow`     | 0→360deg, 3s linear            | Fans ON with 1 active      |
| `spin-fast`     | 0→360deg, 1s linear            | Fans ON with 2+ active     |
| `pulse-neon`    | box-shadow 5px→15px→5px, 2s    | Active device card borders |
| `pulse-alert`   | background-color rgba fade, 2s | Critical alert cards       |

---

## Real-Time Data Flow

```
Socket.IO server (api-server)
    ↕
Device Simulator (random toggle every 8–20s)
    │
    ├── emit device:update  → update rooms query cache
    ├── emit stats:update   → update stats query cache
    ├── emit history:new    → prepend to history query cache
    └── emit alert:new      → prepend to alerts query cache
```

All cache updates happen in `useSocket` hook via `queryClient.setQueryData`, so the UI reflects changes instantly without a refetch round-trip.

---

## Custom Scrollbar

Panels with overflow use `.custom-scrollbar`:

- Width: 4px
- Track: transparent
- Thumb: `border-radius 2px`, `bg-border` color

---

## Grid overlay (Blueprint background)

```css
background:
  linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
  linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
background-size: 20px 20px;
opacity: 0.2;
```
