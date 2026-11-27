/**
 * FITLY Vision-Capable Product Image Analysis
 *
 * Validates uploaded product photographs (JPEG/PNG/WebP, <= 5MB) and compares
 * domain-specific visual features using the configured vision-capable LLM.
 *
 * If no vision provider is configured, returns status "unavailable" rather than
 * fabricating visual similarity results.
 */

import { getAIConfig } from "@/lib/ai/provider";
import { ProductDomain } from "./types";

export interface ImageAnalysisInput {
  domain: ProductDomain;
  referenceImageDataUrl?: string | null;
  marketplaceImageDataUrl?: string | null;
  purchasedImageDataUrl?: string | null;
  packagingImageDataUrl?: string | null;
  labelImageDataUrl?: string | null;
}

export interface VisionAnalysisResult {
  status: "analyzed" | "unavailable" | "invalid_input";
  provider: string;
  model: string;
  visualSimilaritySummary: string;
  observedFeatures: string[];
  discrepancies: string[];
  cautionNotice: string;
}

const ALLOWED_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateImageDataUrl(dataUrl: string | null | undefined): {
  valid: boolean;
  mimeType?: string;
  base64Data?: string;
  error?: string;
} {
  if (!dataUrl) return { valid: false, error: "Empty image" };
  const match = dataUrl.trim().match(ALLOWED_DATA_URL_RE);
  if (!match) {
    return { valid: false, error: "Only JPEG, PNG, and WebP base64 images are supported." };
  }
  const approxBytes = Math.floor((match[2].length * 3) / 4);
  if (approxBytes > MAX_IMAGE_BYTES) {
    return { valid: false, error: "Image exceeds 5 MB maximum size limit." };
  }
  return { valid: true, mimeType: `image/${match[1].toLowerCase() === "jpg" ? "jpeg" : match[1].toLowerCase()}`, base64Data: match[2] };
}

function getDomainPromptFocus(domain: ProductDomain): string {
  if (domain === "footwear") {
    return "Focus on shoe tongue, heel counter, midsole shape, outsole pattern, logo placement, stitching, and visible article number label.";
  }
  if (domain === "electronics") {
    return "Focus on model label, serial number formatting, packaging print quality, and manufacturer/regulatory markings.";
  }
  return "Focus on neck label, wash-care label, seam stitching, fabric weave/details, hang tag, and visible model identifiers.";
}

export async function analyzeProductImages(input: ImageAnalysisInput): Promise<VisionAnalysisResult> {
  const candidates = [
    { role: "reference", url: input.referenceImageDataUrl },
    { role: "marketplace", url: input.marketplaceImageDataUrl },
    { role: "purchased", url: input.purchasedImageDataUrl },
    { role: "packaging", url: input.packagingImageDataUrl },
    { role: "label", url: input.labelImageDataUrl },
  ].filter((c) => Boolean(c.url));

  if (candidates.length === 0) {
    return {
      status: "invalid_input",
      provider: "none",
      model: "none",
      visualSimilaritySummary: "No product images were uploaded for visual analysis.",
      observedFeatures: [],
      discrepancies: [],
      cautionNotice: "Visual similarity is supporting evidence only and never proves authenticity.",
    };
  }

  const validatedImages: Array<{ role: string; mimeType: string; base64Data: string }> = [];
  for (const c of candidates) {
    const v = validateImageDataUrl(c.url);
    if (!v.valid || !v.mimeType || !v.base64Data) {
      return {
        status: "invalid_input",
        provider: "none",
        model: "none",
        visualSimilaritySummary: v.error || "Invalid uploaded image.",
        observedFeatures: [],
        discrepancies: [],
        cautionNotice: "Visual similarity is supporting evidence only and never proves authenticity.",
      };
    }
    validatedImages.push({ role: c.role, mimeType: v.mimeType, base64Data: v.base64Data });
  }

  const config = getAIConfig();
  if (config.provider === "deterministic" || !config.apiKey) {
    return {
      status: "unavailable",
      provider: "none",
      model: "none",
      visualSimilaritySummary:
        "Image analysis is unavailable because no vision-capable AI provider key (OPENAI_API_KEY, GEMINI_API_KEY, or ANTHROPIC_API_KEY) is configured.",
      observedFeatures: [],
      discrepancies: [],
      cautionNotice:
        "FITLY does not fabricate visual similarity scores when a vision provider is unavailable.",
    };
  }

  const prompt = `You are FITLY's Product Visual Comparison Analyst.
${getDomainPromptFocus(input.domain)}
Compare the provided images (${validatedImages.map((v) => v.role).join(", ")}).
Return JSON ONLY:
{
  "visualSimilaritySummary": string,
  "observedFeatures": string[],
  "discrepancies": string[]
}
Never claim that matching images prove physical authenticity.`;

  try {
    if (config.provider === "openai") {
      const content = [
        { type: "text", text: prompt },
        ...validatedImages.map((img) => ({
          type: "image_url",
          image_url: { url: `data:${img.mimeType};base64,${img.base64Data}` },
        })),
      ];
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content }],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`OpenAI vision error ${res.status}`);
      const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}") as Record<string, unknown>;
      return {
        status: "analyzed",
        provider: config.provider,
        model: config.model,
        visualSimilaritySummary: String(parsed.visualSimilaritySummary || "Visual inspection completed."),
        observedFeatures: Array.isArray(parsed.observedFeatures)
          ? parsed.observedFeatures.filter((x): x is string => typeof x === "string")
          : [],
        discrepancies: Array.isArray(parsed.discrepancies)
          ? parsed.discrepancies.filter((x): x is string => typeof x === "string")
          : [],
        cautionNotice: "Visual similarity is supporting evidence only; counterfeits can copy official imagery.",
      };
    }

    if (config.provider === "gemini") {
      const parts = [
        { text: prompt },
        ...validatedImages.map((img) => ({
          inlineData: { mimeType: img.mimeType, data: img.base64Data },
        })),
      ];
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`Gemini vision error ${res.status}`);
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const parsed = JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text || "{}") as Record<string, unknown>;
      return {
        status: "analyzed",
        provider: config.provider,
        model: config.model,
        visualSimilaritySummary: String(parsed.visualSimilaritySummary || "Visual inspection completed."),
        observedFeatures: Array.isArray(parsed.observedFeatures)
          ? parsed.observedFeatures.filter((x): x is string => typeof x === "string")
          : [],
        discrepancies: Array.isArray(parsed.discrepancies)
          ? parsed.discrepancies.filter((x): x is string => typeof x === "string")
          : [],
        cautionNotice: "Visual similarity is supporting evidence only; counterfeits can copy official imagery.",
      };
    }
  } catch {
    return {
      status: "unavailable",
      provider: config.provider,
      model: config.model,
      visualSimilaritySummary: "Vision analysis request failed or timed out; no fabricated results returned.",
      observedFeatures: [],
      discrepancies: [],
      cautionNotice: "Visual similarity is supporting evidence only and never proves authenticity.",
    };
  }

  return {
    status: "unavailable",
    provider: config.provider,
    model: config.model,
    visualSimilaritySummary: "Configured AI provider does not support image analysis in this adapter.",
    observedFeatures: [],
    discrepancies: [],
    cautionNotice: "Visual similarity is supporting evidence only and never proves authenticity.",
  };
}
