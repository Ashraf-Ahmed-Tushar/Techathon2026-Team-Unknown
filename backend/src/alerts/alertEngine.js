import { ROOMS } from "../devices/deviceFactory.js";
import { getAllDevices, getDevicesByRoom } from "../devices/deviceStore.js";

const OFFICE_HOURS = { start: 9, end: 17 };
const CONTINUOUS_ON_THRESHOLD_MS = 2 * 60 * 60 * 1000;
const OFFICE_TIMEZONE = "Asia/Dhaka";

const alertHistory = [];
const activeConditions = new Set();

function conditionKey(alert) {
  return `${alert.type}:${alert.deviceId || alert.room}`;
}

function isOutsideOfficeHours(date = new Date()) {
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: OFFICE_TIMEZONE,
    hour: "numeric",
    hour12: false,
  }).format(date);
  const hour = parseInt(hourStr, 10) % 24;
  return hour < OFFICE_HOURS.start || hour >= OFFICE_HOURS.end;
}

function computeLiveAlerts() {
  const alerts = [];
  const now = new Date();

  if (isOutsideOfficeHours(now)) {
    const onDevices = getAllDevices().filter((d) => d.status === "on");
    for (const device of onDevices) {
      alerts.push({
        type: "after-hours",
        message: `${device.id} is ON outside office hours`,
        deviceId: device.id,
        room: device.room,
        timestamp: now.toISOString(),
      });
    }
  }

  for (const room of ROOMS) {
    const roomDevices = getDevicesByRoom(room);
    const allOn = roomDevices.every((d) => d.status === "on");
    if (allOn) {
      const oldestChange = roomDevices.reduce((oldest, d) => {
        const t = new Date(d.lastChanged).getTime();
        return t < oldest ? t : oldest;
      }, Infinity);

      const onDurationMs = now.getTime() - oldestChange;
      if (onDurationMs >= CONTINUOUS_ON_THRESHOLD_MS) {
        alerts.push({
          type: "continuous-on",
          message: `${room} has had all devices ON for over 2 hours`,
          room,
          timestamp: now.toISOString(),
        });
      }
    }
  }

  for (const device of getAllDevices()) {
    if (device.status !== "on") continue;
    const onDurationMs = now.getTime() - new Date(device.lastChanged).getTime();
    if (onDurationMs >= CONTINUOUS_ON_THRESHOLD_MS) {
      alerts.push({
        type: "device-runtime",
        message: `${device.id} has been ON for over 2 hours`,
        deviceId: device.id,
        room: device.room,
        timestamp: now.toISOString(),
      });
    }
  }

  return alerts;
}

export function getActiveAlerts() {
  const live = computeLiveAlerts();
  const liveKeys = new Set();

  for (const alert of live) {
    const key = conditionKey(alert);
    liveKeys.add(key);

    if (!activeConditions.has(key)) {
      activeConditions.add(key);
      alertHistory.push({
        ...alert,
        id: `${key}:${Date.now()}`,
      });
    }
  }

  for (const key of activeConditions) {
    if (!liveKeys.has(key)) {
      activeConditions.delete(key);
    }
  }

  return alertHistory
    .slice()
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}
