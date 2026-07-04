import { Server } from "socket.io";
import { onChange, getAllDevices, getTotalPower, getPowerByRoom } from "../devices/deviceStore.js";
import { getActiveAlerts } from "../alerts/alertEngine.js";
import { getSimulatorState, onControlChange } from "../simulator/simulatorControl.js";

const ALERT_BROADCAST_INTERVAL_MS = 15 * 1000;

function buildSnapshot() {
  return {
    devices: getAllDevices(),
    totalWatts: getTotalPower(),
    perRoomWatts: getPowerByRoom(),
    alerts: getActiveAlerts(),
    simulator: getSimulatorState(),
  };
}

export function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  io.on("connection", (socket) => {
    socket.emit("snapshot", buildSnapshot());
  });

  onChange(() => {
    io.emit("deviceUpdate", buildSnapshot());
  });

  onControlChange(() => {
    io.emit("deviceUpdate", buildSnapshot());
  });

  setInterval(() => {
    io.emit("deviceUpdate", buildSnapshot());
  }, ALERT_BROADCAST_INTERVAL_MS);

  return io;
}
