import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";

const BACKEND_URL = "http://localhost:4000";

function stableAlertKey(alert) {
  return alert.id || `${alert.type}:${alert.deviceId || alert.room}`;
}

function mergeAlerts(existing, incoming) {
  const map = new Map();

  for (const alert of existing) {
    const key = alert.id || stableAlertKey(alert);
    map.set(key, { ...alert, id: key });
  }

  for (const alert of incoming) {
    const key = alert.id || stableAlertKey(alert);
    map.set(key, { ...alert, id: key });
  }

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function useOfficeData() {
  const [devices, setDevices] = useState([]);
  const [totalWatts, setTotalWatts] = useState(0);
  const [perRoomWatts, setPerRoomWatts] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [simulator, setSimulator] = useState({ autoRunning: true, intervalMs: 7000 });
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);
  const alertsRef = useRef([]);

  const applyAlerts = useCallback((incoming) => {
    const merged = mergeAlerts(alertsRef.current, incoming ?? []);
    alertsRef.current = merged;
    setAlerts(merged);
  }, []);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/alerts`)
      .then((res) => res.json())
      .then((data) => applyAlerts(data.alerts))
      .catch(() => {});

    const socket = io(BACKEND_URL);
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    function applySnapshot(payload) {
      setDevices(payload.devices ?? []);
      setTotalWatts(payload.totalWatts ?? 0);
      setPerRoomWatts(payload.perRoomWatts ?? {});
      applyAlerts(payload.alerts);
      if (payload.simulator) setSimulator(payload.simulator);
    }

    socket.on("snapshot", applySnapshot);
    socket.on("deviceUpdate", applySnapshot);

    return () => socket.disconnect();
  }, [applyAlerts]);

  const toggleDevice = useCallback(async (deviceId, currentStatus) => {
    const newStatus = currentStatus === "on" ? "off" : "on";
    await fetch(`${BACKEND_URL}/api/devices/${deviceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
  }, []);

  const setAutoRunning = useCallback(async (isRunning) => {
    await fetch(`${BACKEND_URL}/api/simulator`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoRunning: isRunning }),
    });
  }, []);

  const setIntervalMs = useCallback(async (ms) => {
    await fetch(`${BACKEND_URL}/api/simulator`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intervalMs: ms }),
    });
  }, []);

  return {
    devices,
    totalWatts,
    perRoomWatts,
    alerts,
    simulator,
    connected,
    toggleDevice,
    setAutoRunning,
    setIntervalMs,
  };
}
