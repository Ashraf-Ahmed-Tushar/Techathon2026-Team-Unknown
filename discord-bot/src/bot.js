import { Client, GatewayIntentBits, Partials } from "discord.js";
import "dotenv/config";
import { startAlertWatcher } from "./alerts/alertWatcher.js";
import { handleRoom } from "./commands/room.js";
import { handleStatus } from "./commands/status.js";
import { handleUsage } from "./commands/usage.js";

const PREFIX = "!";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

client.once("ready", () => {
  console.log(`[bot] Logged in as ${client.user.tag}`);
  startAlertWatcher(client, process.env.ALERT_CHANNEL_ID);
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const [cmd, ...args] = message.content.slice(PREFIX.length).trim().split(/\s+/);

  try {
    if (cmd === "status") {
      await message.reply(await handleStatus());
    } else if (cmd === "room") {
      await message.reply(await handleRoom(args[0]));
    } else if (cmd === "usage") {
      await message.reply(await handleUsage());
    } else if (cmd === "help") {
      await message.reply(
        "Commands:\n`!status` — all rooms summary\n`!room <name>` — specific room status (drawing/work1/work2)\n`!usage` — current + estimated daily power usage"
      );
    }
  } catch (err) {
    console.error(`[bot] command "${cmd}" failed:`, err.message);
    await message.reply("Sorry, there was a problem fetching data from the backend. Please make sure the backend is running.");
  }
});

client.login(process.env.DISCORD_TOKEN);
