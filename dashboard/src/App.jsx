import "./App.css";
import ControlPanel from "./components/ControlPanel";
import { useOfficeData } from "./hooks/useOfficeData";

const ROOMS = ["drawing", "work1", "work2"];

const ROOM_LABELS = {
  drawing: "Drawing Room",
  work1: "Work Room 1",
  work2: "Work Room 2",
};

function formatRelativeTime(isoString) {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return "less than a minute ago";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} minute${min !== 1 ? "s" : ""} ago`;
  const hr = Math.floor(min / 60);
  return `${hr} hour${hr !== 1 ? "s" : ""} ago`;
}

function formatDeviceLabel(deviceId) {
  if (!deviceId) return "Unknown";
  const parts = deviceId.split("-");
  const type = parts[parts.length - 2];
  const num = parts[parts.length - 1];
  return `${type.charAt(0).toUpperCase() + type.slice(1)} ${num}`;
}

function getGaugeColor(pct) {
  if (pct > 85) return "gauge-fill-danger";
  if (pct > 60) return "gauge-fill-warning";
  return "gauge-fill-primary";
}

function PowerGauge({ totalWatts, maxWatts }) {
  const pct = maxWatts > 0 ? Math.min(100, (totalWatts / maxWatts) * 100) : 0;
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="panel power-panel">
      <div className="gauge-wrap">
        <svg viewBox="0 0 220 220" className="gauge-svg" aria-hidden="true">
          <circle cx="110" cy="110" r={radius} className="gauge-track" fill="none" strokeWidth="12" />
          <circle
            cx="110"
            cy="110"
            r={radius}
            className={`gauge-fill ${getGaugeColor(pct)}`}
            fill="none"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 110 110)"
          />
        </svg>
        <div className="gauge-center">
          <span className="gauge-value">{totalWatts} W</span>
          <span className="gauge-label">TOTAL LOAD</span>
          <span className="gauge-max">MAX {maxWatts}W</span>
        </div>
      </div>
    </div>
  );
}

function RoomSubMeters({ devices, perRoomWatts }) {
  return (
    <div className="panel room-meters-panel">
      {ROOMS.map((room) => {
        const roomDevices = devices.filter((d) => d.room === room);
        const onCount = roomDevices.filter((d) => d.status === "on").length;
        const watts = perRoomWatts[room] || 0;
        const pct = Math.min(100, (watts / 250) * 100);

        return (
          <div key={room} className="room-meter-row">
            <div className="room-meter-header">
              <span className="room-meter-name">{ROOM_LABELS[room]}</span>
              <span className="room-meter-stats">
                <span className="room-meter-on">{onCount} / {roomDevices.length} ON</span>
                <span className="room-meter-watts">{watts}W</span>
              </span>
            </div>
            <div className="room-meter-track">
              <div className="room-meter-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FanIcon({ active }) {
  const blades = [0, 90, 180, 270];
  return (
    <svg viewBox="0 0 32 32" className="device-svg" aria-hidden="true">
      <circle cx="16" cy="16" r="14" className={`device-ring ${active ? "on" : "off"}`} />
      <g className="fan-blades">
        {active && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 16 16"
            to="360 16 16"
            dur="1.8s"
            repeatCount="indefinite"
          />
        )}
        {blades.map((angle) => (
          <path
            key={angle}
            d="M16 16 L13.2 6 Q16 4.5 18.8 6 Z"
            className={`fan-blade ${active ? "on" : "off"}`}
            transform={`rotate(${angle} 16 16)`}
          />
        ))}
      </g>
      <circle cx="16" cy="16" r="3" className={`device-hub ${active ? "on" : "off"}`} />
    </svg>
  );
}

function LightIcon({ active }) {
  return (
    <svg viewBox="0 0 32 32" className="device-svg" aria-hidden="true">
      <circle cx="16" cy="14" r="7" className={`light-bulb ${active ? "on" : "off"}`} />
      <path d="M13 21h6v2h-6z" className={`light-base ${active ? "on" : "off"}`} />
      <path d="M14 24h4v1.5h-4z" className={`light-base ${active ? "on" : "off"}`} />
    </svg>
  );
}

function DeviceTile({ device, onToggleDevice }) {
  const isOn = device.status === "on";
  const isFan = device.type === "fan";

  return (
    <button
      type="button"
      className={`device-tile ${isFan ? "fan" : "light"} ${isOn ? "on" : "off"}`}
      onClick={() => onToggleDevice(device.id, device.status)}
      title={`${formatDeviceLabel(device.id)} — click to toggle`}
    >
      <span className="device-tile-icon">{isFan ? <FanIcon active={isOn} /> : <LightIcon active={isOn} />}</span>
      <span className="device-tile-label">{formatDeviceLabel(device.id)}</span>
      <span className={`device-tile-status ${isOn ? "on" : "off"}`} />
    </button>
  );
}

function FacilityRoom({ room, devices, onToggleDevice }) {
  const lights = devices.filter((d) => d.type === "light");
  const fans = devices.filter((d) => d.type === "fan");
  const onCount = devices.filter((d) => d.status === "on").length;

  return (
    <div className="facility-room">
      <div className="facility-room-header">
        <h3 className="facility-room-name">{ROOM_LABELS[room]}</h3>
        <span className="facility-room-count">{onCount}/{devices.length} on</span>
      </div>
      <div className="device-group">
        <span className="device-group-label">Lights</span>
        <div className="device-row">
          {lights.map((device) => (
            <DeviceTile key={device.id} device={device} onToggleDevice={onToggleDevice} />
          ))}
        </div>
      </div>
      <div className="device-group">
        <span className="device-group-label">Fans</span>
        <div className="device-row">
          {fans.map((device) => (
            <DeviceTile key={device.id} device={device} onToggleDevice={onToggleDevice} />
          ))}
        </div>
      </div>
    </div>
  );
}

function FacilityMap({ devices, onToggleDevice }) {
  return (
    <div className="panel facility-map-panel">
      <h2 className="section-title">FACILITY MAP</h2>
      <div className="facility-grid">
        {ROOMS.map((room) => (
          <FacilityRoom
            key={room}
            room={room}
            devices={devices.filter((d) => d.room === room)}
            onToggleDevice={onToggleDevice}
          />
        ))}
      </div>
    </div>
  );
}

function alertKey(alert) {
  return `${alert.type}:${alert.deviceId || alert.room}`;
}

function AlertsList({ alerts }) {
  return (
    <div className="panel alerts-panel">
      <h2 className="alerts-heading">
        <span className="alerts-icon">⚠</span> ACTIVE ALERTS ({alerts.length})
      </h2>
      {alerts.length === 0 ? (
        <div className="no-alerts-state">
          <span className="no-alerts-icon">✓</span>
          <p>All Systems Nominal</p>
        </div>
      ) : (
        <ul className="alert-list">
          {alerts.map((alert) => {
            const isAfterHours = alert.type === "after-hours";
            const isDeviceRuntime = alert.type === "device-runtime";
            const deviceLabel = formatDeviceLabel(alert.deviceId);
            const roomLabel = ROOM_LABELS[alert.room] || alert.room;

            const tagLabel = isAfterHours
              ? "AFTER HOURS"
              : isDeviceRuntime
                ? "RUNTIME"
                : "CRITICAL";

            const cardClass = isAfterHours
              ? "alert-warning"
              : isDeviceRuntime
                ? "alert-warning"
                : "alert-critical";

            const message = isAfterHours
              ? `${deviceLabel} in ${roomLabel} is ON outside office hours (9AM–5PM)`
              : isDeviceRuntime
                ? `${deviceLabel} in ${roomLabel} has been ON for over 2 hours`
                : alert.message;

            return (
              <li key={alert.id || alertKey(alert)} className={`alert-card ${cardClass}`}>
                <div className="alert-card-header">
                  <span className="alert-tag">{tagLabel}</span>
                  <span className="alert-relative">{formatRelativeTime(alert.timestamp)}</span>
                </div>
                <p className="alert-card-message">{message}</p>
                <p className="alert-card-meta">
                  Location: {roomLabel}
                  {alert.deviceId ? ` • Device: ${deviceLabel}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function App() {
  const {
    devices,
    totalWatts,
    perRoomWatts,
    alerts,
    simulator,
    connected,
    toggleDevice,
    setAutoRunning,
    setIntervalMs,
  } = useOfficeData();

  const onCount = devices.filter((d) => d.status === "on").length;
  const maxWatts = devices.reduce((sum, d) => sum + d.wattage, 0);
  const estDailyKwh = ((totalWatts * 8.33) / 1000).toFixed(2);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>OFFICE OPS CENTER</h1>
          <p className={`live-status ${connected ? "active" : ""}`}>
            <span className="live-dot" />
            {connected ? "LIVE MONITORING ACTIVE" : "CONNECTION LOST"}
          </p>
        </div>
        <div className="header-metrics">
          <div className="header-metric">
            <span className="metric-label">EST. DAILY KWH</span>
            <span className="metric-value">{estDailyKwh}</span>
          </div>
          <div className="header-divider" />
          <div className="header-metric">
            <span className="metric-label">ACTIVE DEVICES</span>
            <span className="metric-value accent">
              {onCount} / {devices.length || 15}
            </span>
          </div>
        </div>
      </header>

      <main className="app-grid">
        <div className="col-left">
          <PowerGauge totalWatts={totalWatts} maxWatts={maxWatts} />
          <RoomSubMeters devices={devices} perRoomWatts={perRoomWatts} />
        </div>
        <div className="col-center">
          <FacilityMap devices={devices} onToggleDevice={toggleDevice} />
        </div>
        <div className="col-right">
          <AlertsList alerts={alerts} />
        </div>
      </main>

      <div className="admin-panels">
        <ControlPanel
          simulator={simulator}
          onSetAutoRunning={setAutoRunning}
          onSetIntervalMs={setIntervalMs}
        />
      </div>
    </div>
  );
}
