/**
 * AI-powered content summarization using the Anthropic API.
 * Falls back to extractive summarization when no API key is configured.
 */

import Anthropic from "@anthropic-ai/sdk";
import { PageMetadata } from "./fetcher";
import { SummaryLength } from "./config";

export interface Summary {
  text: string;
  keyPoints: string[];
  method: "ai" | "extractive";
}

const LENGTH_MAP: Record<SummaryLength, { maxTokens: number; sentences: number }> = {
  short: { maxTokens: 100, sentences: 1 },
  medium: { maxTokens: 200, sentences: 3 },
  long: { maxTokens: 400, sentences: 5 },
};

export class Summarizer {
  private client: Anthropic | null;
  private summaryLength: SummaryLength;

  constructor(apiKey: string | undefined, summaryLength: SummaryLength) {
    this.client = apiKey ? new Anthropic({ apiKey }) : null;
    this.summaryLength = summaryLength;
  }

  async summarize(page: PageMetadata): Promise<Summary> {
    if (this.client && page.textContent.length > 100) {
      return this.aiSummarize(page);
    }
    return this.extractiveSummarize(page);
  }

  private async aiSummarize(page: PageMetadata): Promise<Summary> {
    const { maxTokens, sentences } = LENGTH_MAP[this.summaryLength];

    const prompt = `Summarize the following web page content in ${sentences} sentence(s). Also extract 2-4 key points as a bullet list.

Title: ${page.title}
URL: ${page.url}
Description: ${page.description}

Content:
${page.textContent.slice(0, 3000)}

Respond in this exact format:
SUMMARY: <your summary>
KEY POINTS:
- <point 1>
- <point 2>
- <point 3>`;

    try {
      const response = await this.client!.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
      });

      const text =
        response.content[0].type === "text" ? response.content[0].text : "";

      return this.parseAiResponse(text);
    } catch (error) {
      console.warn("AI summarization failed, falling back to extractive:", error);
      return this.extractiveSummarize(page);
    }
  }

  private parseAiResponse(text: string): Summary {
    const summaryMatch = text.match(/SUMMARY:\s*(.+?)(?=KEY POINTS:|$)/s);
    const keyPointsMatch = text.match(/KEY POINTS:\s*([\s\S]+)/);

    const summaryText = summaryMatch?.[1]?.trim() || text.trim();
    const keyPoints = keyPointsMatch
      ? keyPointsMatch[1]
          .split("\n")
          .map((line) => line.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean)
      : [];

    return {
      text: summaryText,
      keyPoints,
      method: "ai",
    };
  }

  private extractiveSummarize(page: PageMetadata): Summary {
    // Use description as summary if available, otherwise extract from content
    let text = page.description;

    if (!text && page.textContent) {
      // Take the first few sentences
      const { sentences } = LENGTH_MAP[this.summaryLength];
      const allSentences = page.textContent
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 20);
      text = allSentences.slice(0, sentences).join(". ");
      if (text) text += ".";
    }

    if (!text) {
      text = page.title || "No description available.";
    }

    // Truncate if too long
    if (text.length > 300) {
      text = text.slice(0, 297) + "...";
    }

    return {
      text,
      keyPoints: [],
      method: "extractive",
    };
  }
}
