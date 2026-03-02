import dotenv from "dotenv";

dotenv.config();

export type SummaryLength = "short" | "medium" | "long";

export interface Config {
  discordToken: string;
  anthropicApiKey: string | undefined;
  maxLinksPerMessage: number;
  summaryLength: SummaryLength;
  monitoredChannels: string[];
  useThreads: boolean;
}

function getEnvOrThrow(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function parseSummaryLength(value: string | undefined): SummaryLength {
  if (value === "short" || value === "medium" || value === "long") {
    return value;
  }
  return "medium";
}

export function loadConfig(): Config {
  return {
    discordToken: getEnvOrThrow("DISCORD_TOKEN"),
    anthropicApiKey: process.env.ANTHROPIC_API_KEY || undefined,
    maxLinksPerMessage: parseInt(process.env.MAX_LINKS_PER_MESSAGE || "3", 10),
    summaryLength: parseSummaryLength(process.env.SUMMARY_LENGTH),
    monitoredChannels: (process.env.MONITORED_CHANNELS || "")
      .split(",")
      .map((ch) => ch.trim())
      .filter(Boolean),
    useThreads: process.env.USE_THREADS !== "false",
  };
}
