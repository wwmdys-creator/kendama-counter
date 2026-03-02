/**
 * Detects and extracts URLs from message content.
 */

// Matches http/https URLs, including those with paths, query params, and fragments
const URL_REGEX =
  /https?:\/\/(?:[-\w.])+(?::\d+)?(?:\/[-\w.~:/?#[\]@!$&'()*+,;=%]*)?/gi;

// Domains to skip (Discord's own embeds, images, etc.)
const SKIP_DOMAINS = new Set([
  "cdn.discordapp.com",
  "media.discordapp.net",
  "tenor.com",
  "giphy.com",
]);

// File extensions to skip (images, videos, audio)
const SKIP_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".svg",
  ".mp4",
  ".webm",
  ".mov",
  ".mp3",
  ".wav",
  ".ogg",
]);

export interface DetectedLink {
  url: string;
  domain: string;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function getExtension(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const lastDot = pathname.lastIndexOf(".");
    if (lastDot === -1) return "";
    return pathname.slice(lastDot).toLowerCase();
  } catch {
    return "";
  }
}

function shouldSkip(url: string): boolean {
  const domain = getDomain(url);
  if (SKIP_DOMAINS.has(domain)) return true;

  const ext = getExtension(url);
  if (SKIP_EXTENSIONS.has(ext)) return true;

  return false;
}

export function detectLinks(content: string): DetectedLink[] {
  const matches = content.match(URL_REGEX);
  if (!matches) return [];

  const seen = new Set<string>();
  const links: DetectedLink[] = [];

  for (const url of matches) {
    // Deduplicate
    if (seen.has(url)) continue;
    seen.add(url);

    // Skip media and Discord CDN links
    if (shouldSkip(url)) continue;

    links.push({
      url,
      domain: getDomain(url),
    });
  }

  return links;
}
