import { getAlerts } from "../api/officeApi.js";

const POLL_INTERVAL_MS = 15000;
const seenAlertKeys = new Set();

function alertKey(alert) {
  const minuteBucket = alert.timestamp.slice(0, 16);
  return `${alert.type}:${alert.deviceId || alert.room}:${minuteBucket}`;
}

export function startAlertWatcher(client, channelId) {
  if (!channelId) {
    console.warn("[alertWatcher] ALERT_CHANNEL_ID not set — proactive alerts disabled.");
    return () => {};
  }

  const intervalId = setInterval(async () => {
    try {
      const alerts = await getAlerts();
      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (!channel) return;

      for (const alert of alerts) {
        const key = alertKey(alert);
        if (seenAlertKeys.has(key)) continue;
        seenAlertKeys.add(key);
        await channel.send(`⚠️ Hey! ${alert.message}. Did someone forget to turn it off?`);
      }
    } catch (err) {
      console.error("[alertWatcher] poll failed:", err.message);
    }
  }, POLL_INTERVAL_MS);

  return () => clearInterval(intervalId);
}
