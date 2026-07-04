# Office Power Monitor

A real-time office device monitoring system built for the hackathon problem: *"Lights, Fans, Discord: The Boss's Big Idea"*.

The system simulates 18 devices (fans + lights) across 3 office rooms, streams live state to a web dashboard over Socket.IO, detects usage anomalies, and answers questions through a Discord bot — all reading from a single shared backend.

---

## Architecture

```
[Simulated Device Layer]
        │
        ▼
[Backend API — Express + Socket.IO]  ← single source of truth
     ┌──┴──┐
     ▼     ▼
[Web UI]  [Discord Bot]
```

- **Backend** owns all device state in memory. It runs a simulator that randomly toggles devices every few seconds to produce live data.
- **Dashboard** connects via Socket.IO for real-time push updates — no manual page refresh needed.
- **Discord bot** reads the same backend via REST API — both interfaces always reflect the same live reality.

---

## Project Structure

```
office-monitor/
├── backend/                  Express + Socket.IO API server
│   └── src/
│       ├── server.js         Entry point — wires everything together
│       ├── api/routes.js     REST API endpoints
│       ├── devices/
│       │   ├── deviceFactory.js   Creates the 18 initial devices
│       │   └── deviceStore.js     In-memory state store (single source of truth)
│       ├── simulator/
│       │   ├── simulator.js       Randomly toggles devices on a timer
│       │   └── simulatorControl.js  Auto-run on/off + interval settings
│       ├── alerts/
│       │   └── alertEngine.js     Detects after-hours and continuous-on anomalies
│       └── socket/
│           └── socketServer.js    Broadcasts state changes to all dashboard clients
│
├── dashboard/                React + Vite web dashboard
│   └── src/
│       ├── App.jsx           Main layout — power gauge, facility map, alerts
│       ├── components/
│       │   ├── ControlPanel.jsx   Simulator controls (auto-run, interval)
│       │   ├── DevicePanel.jsx    Device chip grid with click-to-toggle
│       │   ├── FloorPlan.jsx      SVG office layout with live device states
│       │   ├── PowerMeter.jsx     Per-room power bar chart
│       │   └── AlertsPanel.jsx    Active alert list
│       └── hooks/
│           └── useOfficeData.js   Socket.IO connection + state management
│
└── discord-bot/              Discord.js bot
    └── src/
        ├── bot.js            Entry point — command router
        ├── api/officeApi.js  Fetches data from backend REST API
        ├── commands/
        │   ├── status.js     !status — all rooms summary
        │   ├── room.js       !room <name> — single room detail
        │   ├── usage.js      !usage — power + estimated kWh
        │   └── format.js     Shared formatting helpers
        ├── llm/
        │   └── humanize.js   Groq LLM wrapper for conversational responses
        └── alerts/
            └── alertWatcher.js   Polls for alerts and posts to Discord channel
```

---

## Device Setup

**3 rooms × 6 devices = 18 devices total**

| Room | Fans | Lights |
|---|---|---|
| Drawing Room | 2 × 60W | 3 × 15W |
| Work Room 1 | 2 × 60W | 3 × 15W |
| Work Room 2 | 2 × 60W | 3 × 15W |

Device IDs follow the pattern `<room>-<type>-<number>`, e.g. `work1-fan-2`, `drawing-light-3`.

---

## Prerequisites

- **Node.js** v18 or newer — check with `node -v`
- **npm** — comes with Node
- A **Discord bot token** — required only for the bot (see Step 4)
- A **Groq API key** — optional; bot falls back to plain-text responses without it

---

## Setup & Installation

Install each service separately — they have independent `package.json` files.

```bash
cd backend && npm install
cd ../dashboard && npm install
cd ../discord-bot && npm install
```

---

## Running the Project

You need **3 terminal tabs** — start them in order.

### 1. Start the backend (required first)

```bash
cd backend
npm start
```

Expected output:
```
Backend running on http://localhost:4000
```

The backend creates 18 devices in memory and starts the simulator immediately.

### 2. Start the dashboard

```bash
cd dashboard
npm run dev
```

Open the URL Vite prints (typically `http://localhost:5173`). The dashboard connects to the backend and shows live data. The status indicator in the header turns green when connected.

### 3. Configure and start the Discord bot

Create `discord-bot/.env` with:

```env
DISCORD_TOKEN=your_discord_bot_token_here
BACKEND_URL=http://localhost:4000
ALERT_CHANNEL_ID=your_channel_id_here
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=llama-3.1-8b-instant
```

| Variable | Required | Description |
|---|---|---|
| `DISCORD_TOKEN` | Yes | Bot token from Discord Developer Portal |
| `BACKEND_URL` | No | Defaults to `http://localhost:4000` |
| `ALERT_CHANNEL_ID` | No | Channel ID for proactive alert messages |
| `GROQ_API_KEY` | No | Groq API key for LLM responses; falls back to plain text |
| `GROQ_MODEL` | No | Defaults to `llama-3.1-8b-instant` |

Then start the bot:

```bash
cd discord-bot
npm start
```

Expected output:
```
[bot] Logged in as YourBotName#1234
```

---

## Discord Bot Commands

| Command | Response |
|---|---|
| `!status` | Summary of all 3 rooms — e.g. *"Drawing Room: 1 fan ON, 2 lights ON. Work Room 1: all off..."* |
| `!room drawing` | Status of Drawing Room (also accepts `work1`, `work2`) |
| `!usage` | Current total watts + estimated kWh consumed today |
| `!help` | Lists all available commands |

Responses are humanized via Groq LLM when `GROQ_API_KEY` is set. Without it, the bot returns clean plain-text fallback responses.

**Proactive alerts:** If `ALERT_CHANNEL_ID` is set, the bot polls `/api/alerts` every 15 seconds and posts to that channel when a new anomaly is detected — e.g.:
> ⚠️ Hey! drawing-fan-1 is ON outside office hours. Did someone forget to turn it off?

---

## REST API Reference

All endpoints are served at `http://localhost:4000/api`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/devices` | All 18 devices with current state |
| `GET` | `/rooms/:room` | Devices for one room (`drawing`, `work1`, `work2`) |
| `GET` | `/usage` | Total watts + per-room breakdown |
| `GET` | `/alerts` | Active anomaly alerts |
| `GET` | `/simulator` | Current simulator settings |
| `PATCH` | `/devices/:id` | Toggle a device — body: `{ "status": "on" \| "off" }` |
| `PATCH` | `/simulator` | Update simulator — body: `{ "autoRunning": bool, "intervalMs": number }` |

Quick test (with backend running):

```bash
curl http://localhost:4000/api/devices
curl http://localhost:4000/api/usage
curl http://localhost:4000/api/alerts
curl http://localhost:4000/api/rooms/work1
```

---

## Alert Conditions

| Type | Trigger |
|---|---|
| `after-hours` | Any device is ON outside 9 AM – 5 PM (Asia/Dhaka) |
| `continuous-on` | All devices in a room have been ON for more than 2 hours |
| `device-runtime` | A single device has been ON continuously for more than 2 hours |

Alerts appear in the dashboard's Active Alerts panel and are pushed to Discord if `ALERT_CHANNEL_ID` is configured.

---

## Web Dashboard Features

- **Power Gauge** — animated circular meter showing total office load (W), color-coded green → amber → red
- **Room Sub-Meters** — per-room power bars with live wattage
- **Facility Map** — SVG floor plan; fan blades animate when ON, lights glow when ON; click any device to toggle it
- **Active Alerts Panel** — timestamped, color-coded warning cards
- **Simulation Control** — pause/resume auto-toggle; adjust interval from 1–60 seconds with presets
- **Live Status Indicator** — header turns green (LIVE) or red (DISCONNECTED) based on Socket.IO connection

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Dashboard shows "CONNECTION LOST" | Start the backend first (`cd backend && npm start`) |
| `Cannot find module` on `npm start` | Run `npm install` inside that service's folder |
| Bot exits with login error | Check `DISCORD_TOKEN` in `discord-bot/.env`; regenerate in Discord Developer Portal if needed |
| Bot responds but data seems wrong | Check `BACKEND_URL` in `.env` matches where backend is running |
| Dashboard never auto-updates | Backend simulator should log device toggles every ~7 s — check backend terminal for errors |
| Alerts never appear | Outside office hours (9–5 Dhaka time) or devices haven't been on for 2 hours yet |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express 4, Socket.IO 4 |
| Dashboard | React 19, Vite, plain CSS |
| Discord bot | Discord.js 14, node-fetch |
| LLM | Groq API (`llama-3.1-8b-instant`) |
| Data storage | In-memory (no database required) |
