/**
 * Discord Link Preview Bot
 *
 * Detects links shared in Discord channels, fetches page content,
 * generates AI-powered summaries, and posts rich preview embeds.
 */

import {
  Client,
  GatewayIntentBits,
  Message,
  TextChannel,
  ThreadChannel,
  Events,
} from "discord.js";
import { loadConfig, Config } from "./config";
import { detectLinks, DetectedLink } from "./link-detector";
import { fetchPage, PageMetadata } from "./fetcher";
import { Summarizer } from "./summarizer";
import { buildPreviewEmbed, buildErrorEmbed } from "./embed-builder";

let config: Config;
let summarizer: Summarizer;

function createClient(): Client {
  return new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });
}

function shouldProcessChannel(channelId: string): boolean {
  if (config.monitoredChannels.length === 0) return true;
  return config.monitoredChannels.includes(channelId);
}

async function processLinks(
  message: Message,
  links: DetectedLink[]
): Promise<void> {
  // Limit the number of links to process
  const linksToProcess = links.slice(0, config.maxLinksPerMessage);

  // Fetch all pages in parallel
  const pages = await Promise.all(
    linksToProcess.map((link) => fetchPage(link.url))
  );

  const embeds = [];
  for (let i = 0; i < linksToProcess.length; i++) {
    const page = pages[i];
    if (!page) {
      embeds.push(
        buildErrorEmbed(linksToProcess[i].url, "Could not fetch page content")
      );
      continue;
    }

    try {
      const summary = await summarizer.summarize(page);
      embeds.push(buildPreviewEmbed(page, summary));
    } catch (error) {
      console.error(`Error summarizing ${page.url}:`, error);
      embeds.push(buildErrorEmbed(page.url, "Failed to generate summary"));
    }
  }

  if (embeds.length === 0) return;

  try {
    if (config.useThreads) {
      await replyInThread(message, embeds);
    } else {
      await message.reply({ embeds });
    }
  } catch (error) {
    console.error("Failed to send preview message:", error);
  }
}

async function replyInThread(
  message: Message,
  embeds: ReturnType<typeof buildPreviewEmbed>[]
): Promise<void> {
  const channel = message.channel;

  // If the message is already in a thread, reply directly
  if (channel instanceof ThreadChannel) {
    await channel.send({ embeds });
    return;
  }

  // Otherwise, create or find a thread on the message
  if (channel instanceof TextChannel) {
    const thread = await message.startThread({
      name: `Link Preview`,
      autoArchiveDuration: 60,
    });
    await thread.send({ embeds });
  }
}

function main(): void {
  config = loadConfig();
  summarizer = new Summarizer(config.anthropicApiKey, config.summaryLength);

  const client = createClient();

  client.once(Events.ClientReady, (readyClient) => {
    console.log(`Link Preview Bot is online as ${readyClient.user.tag}`);
    console.log(`Monitoring: ${config.monitoredChannels.length === 0 ? "all channels" : config.monitoredChannels.join(", ")}`);
    console.log(`AI summaries: ${config.anthropicApiKey ? "enabled" : "disabled (no API key)"}`);
    console.log(`Thread replies: ${config.useThreads ? "enabled" : "disabled"}`);
  });

  client.on(Events.MessageCreate, async (message: Message) => {
    // Ignore bot messages
    if (message.author.bot) return;

    // Check if this channel should be monitored
    if (!shouldProcessChannel(message.channelId)) return;

    // Detect links in the message
    const links = detectLinks(message.content);
    if (links.length === 0) return;

    console.log(
      `[${message.guild?.name || "DM"}] Found ${links.length} link(s) from ${message.author.tag}`
    );

    await processLinks(message, links);
  });

  client.on(Events.Error, (error) => {
    console.error("Discord client error:", error);
  });

  client.login(config.discordToken).catch((error) => {
    console.error("Failed to login:", error.message);
    process.exit(1);
  });

  // Graceful shutdown
  process.on("SIGINT", () => {
    console.log("\nShutting down...");
    client.destroy();
    process.exit(0);
  });

  process.on("SIGTERM", () => {
    console.log("\nShutting down...");
    client.destroy();
    process.exit(0);
  });
}

main();
