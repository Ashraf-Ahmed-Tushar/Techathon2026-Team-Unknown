const ROOMS = ["drawing", "work1", "work2"];

const WATTAGE = {
  fan: 60,
  light: 15,
};

export function createInitialDevices() {
  const devices = [];
  const now = new Date().toISOString();

  for (const room of ROOMS) {
    for (let i = 1; i <= 2; i++) {
      devices.push({
        id: `${room}-fan-${i}`,
        type: "fan",
        room,
        status: "off",
        wattage: WATTAGE.fan,
        lastChanged: now,
      });
    }
    for (let i = 1; i <= 3; i++) {
      devices.push({
        id: `${room}-light-${i}`,
        type: "light",
        room,
        status: "off",
        wattage: WATTAGE.light,
        lastChanged: now,
      });
    }
  }

  return devices;
}

export { ROOMS, WATTAGE };
