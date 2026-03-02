/**
 * Fetches web page content and extracts metadata + text content.
 */

import * as cheerio from "cheerio";

export interface PageMetadata {
  url: string;
  title: string;
  description: string;
  siteName: string;
  image: string | null;
  author: string | null;
  publishedDate: string | null;
  textContent: string;
  fetchedAt: Date;
}

const USER_AGENT =
  "Mozilla/5.0 (compatible; DiscordLinkPreviewBot/1.0; +https://github.com/discord-link-preview-bot)";

const FETCH_TIMEOUT_MS = 10_000;
const MAX_CONTENT_LENGTH = 500_000; // 500KB max for HTML

export async function fetchPage(url: string): Promise<PageMetadata | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      redirect: "follow",
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      console.warn(`Failed to fetch ${url}: HTTP ${response.status}`);
      return null;
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      console.warn(`Skipping non-HTML content at ${url}: ${contentType}`);
      return null;
    }

    const contentLength = response.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > MAX_CONTENT_LENGTH) {
      console.warn(`Skipping oversized page at ${url}: ${contentLength} bytes`);
      return null;
    }

    const html = await response.text();
    return extractMetadata(url, html);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      console.warn(`Fetch timed out for ${url}`);
    } else {
      console.warn(`Error fetching ${url}:`, error);
    }
    return null;
  }
}

function extractMetadata(url: string, html: string): PageMetadata {
  const $ = cheerio.load(html);

  // Extract Open Graph and meta tag information
  const title =
    $('meta[property="og:title"]').attr("content") ||
    $('meta[name="twitter:title"]').attr("content") ||
    $("title").text() ||
    "";

  const description =
    $('meta[property="og:description"]').attr("content") ||
    $('meta[name="twitter:description"]').attr("content") ||
    $('meta[name="description"]').attr("content") ||
    "";

  const siteName =
    $('meta[property="og:site_name"]').attr("content") ||
    new URL(url).hostname;

  const image =
    $('meta[property="og:image"]').attr("content") ||
    $('meta[name="twitter:image"]').attr("content") ||
    null;

  const author =
    $('meta[name="author"]').attr("content") ||
    $('meta[property="article:author"]').attr("content") ||
    null;

  const publishedDate =
    $('meta[property="article:published_time"]').attr("content") ||
    $('meta[name="date"]').attr("content") ||
    $("time").first().attr("datetime") ||
    null;

  // Extract main text content
  // Remove script, style, nav, footer, header, aside elements
  $("script, style, nav, footer, header, aside, iframe, noscript").remove();

  // Try to find the main content area
  const mainContent =
    $("article").text() ||
    $("main").text() ||
    $('[role="main"]').text() ||
    $(".post-content, .article-content, .entry-content, .content").text() ||
    $("body").text();

  // Clean up whitespace
  const textContent = mainContent
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 5000); // Limit to ~5000 chars for summarization

  return {
    url,
    title: title.trim(),
    description: description.trim(),
    siteName: siteName.trim(),
    image: image ? resolveUrl(url, image) : null,
    author: author?.trim() || null,
    publishedDate,
    textContent,
    fetchedAt: new Date(),
  };
}

function resolveUrl(base: string, relative: string): string {
  try {
    return new URL(relative, base).href;
  } catch {
    return relative;
  }
}
