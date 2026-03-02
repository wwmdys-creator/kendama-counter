/**
 * Builds rich Discord embeds for link previews.
 */

import { EmbedBuilder, Colors } from "discord.js";
import { PageMetadata } from "./fetcher";
import { Summary } from "./summarizer";

// Color palette by domain category
const DOMAIN_COLORS: Record<string, number> = {
  "github.com": 0x24292e,
  "stackoverflow.com": 0xf48024,
  "reddit.com": 0xff4500,
  "twitter.com": 0x1da1f2,
  "x.com": 0x000000,
  "youtube.com": 0xff0000,
  "medium.com": 0x00ab6c,
  "dev.to": 0x0a0a0a,
  "news.ycombinator.com": 0xff6600,
  "arxiv.org": 0xb31b1b,
  "wikipedia.org": 0x636466,
};

function getColorForDomain(domain: string): number {
  // Check exact match first
  if (DOMAIN_COLORS[domain]) return DOMAIN_COLORS[domain];

  // Check if the domain ends with a known domain (e.g., en.wikipedia.org)
  for (const [knownDomain, color] of Object.entries(DOMAIN_COLORS)) {
    if (domain.endsWith(knownDomain)) return color;
  }

  return Colors.Blurple;
}

function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

export function buildPreviewEmbed(
  page: PageMetadata,
  summary: Summary
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(getColorForDomain(page.siteName.toLowerCase().replace(/\s/g, "")))
    .setURL(page.url);

  // Title
  if (page.title) {
    const title =
      page.title.length > 256 ? page.title.slice(0, 253) + "..." : page.title;
    embed.setTitle(title);
  }

  // Description: summary text + key points
  let description = summary.text;
  if (summary.keyPoints.length > 0) {
    description += "\n\n**Key Points:**\n";
    description += summary.keyPoints.map((p) => `> ${p}`).join("\n");
  }
  if (description.length > 4096) {
    description = description.slice(0, 4093) + "...";
  }
  embed.setDescription(description);

  // Thumbnail image
  if (page.image) {
    embed.setThumbnail(page.image);
  }

  // Footer with site name and metadata
  const footerParts: string[] = [page.siteName];
  if (page.author) footerParts.push(`by ${page.author}`);
  const dateStr = formatDate(page.publishedDate);
  if (dateStr) footerParts.push(dateStr);
  if (summary.method === "ai") footerParts.push("AI Summary");

  embed.setFooter({ text: footerParts.join(" · ") });

  // Color based on domain
  embed.setColor(getColorForDomain(page.siteName.toLowerCase()));

  return embed;
}

export function buildErrorEmbed(url: string, reason: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(Colors.Red)
    .setDescription(`Could not preview: [${url}](${url})\n*${reason}*`)
    .setFooter({ text: "Link Preview Bot" });
}
