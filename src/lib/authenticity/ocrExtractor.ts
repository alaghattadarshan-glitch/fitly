/**
 * FITLY Image OCR & Label Identifier Extractor
 *
 * Extracts raw text from uploaded label/box/tag/invoice images when a vision/OCR
 * provider is configured, parses structured identifiers deterministically, and
 * redacts sensitive personal/invoice PII before storage.
 */

import { getAIConfig } from "@/lib/ai/provider";
import { validateImageDataUrl } from "./visionAnalyzer";

export interface OcrExtractionResult {
  status: "extracted" | "unavailable" | "invalid_input";
  rawText: string;
  sanitizedText: string;
  brandName: string | null;
  articleNumber: string | null;
  modelNumber: string | null;
  sku: string | null;
  sizeLabel: string | null;
  serialNumber: string | null;
  manufacturingInfo: string | null;
  note: string;
}

export function redactInvoicePii(text: string): string {
  return text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[REDACTED_EMAIL]")
    .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, "[REDACTED_PHONE]")
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, "[REDACTED_ID]")
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[REDACTED_PAN]");
}

export function parseStructuredLabelFields(text: string): {
  brandName: string | null;
  articleNumber: string | null;
  modelNumber: string | null;
  sku: string | null;
  sizeLabel: string | null;
  serialNumber: string | null;
  manufacturingInfo: string | null;
} {
  const cleaned = redactInvoicePii(text).trim();
  const artMatch =
    cleaned.match(/(?:art(?:icle)?|style|model)[\s:#.-]*([A-Z0-9]{2,6}[-]?[A-Z0-9]{3,6})/i) ||
    cleaned.match(/\b([A-Z]{2}\d{4}|[A-Z0-9]{5,6}-\d{3}|\d{5}-\d{4})\b/i);
  const skuMatch = cleaned.match(/(?:sku)[\s:#.-]*([A-Z0-9-]{4,18})/i);
  const sizeMatch = cleaned.match(/(?:size|uk|us|eu)[\s:#.-]*([A-Z0-9/.]{1,6})/i);
  const serialMatch = cleaned.match(/(?:s\/n|serial)[\s:#.-]*([A-Z0-9-]{5,20})/i);
  const mfgMatch = cleaned.match(/(?:made in|country of origin|mfg(?:d)? by)[\s:#.-]*([A-Za-z0-9 ,.-]{3,40})/i);
  const brandMatch = cleaned.match(/\b(Adidas|Nike|Puma|Reebok|New Balance|Levi's|Zara|H&M|Samsung)\b/i);

  const code = artMatch ? artMatch[1].toUpperCase() : null;
  return {
    brandName: brandMatch ? brandMatch[1] : null,
    articleNumber: code,
    modelNumber: code,
    sku: skuMatch ? skuMatch[1].toUpperCase() : code,
    sizeLabel: sizeMatch ? sizeMatch[1].toUpperCase() : null,
    serialNumber: serialMatch ? serialMatch[1].toUpperCase() : null,
    manufacturingInfo: mfgMatch ? mfgMatch[1].trim() : null,
  };
}

export async function extractOcrFromImage(imageDataUrl: string): Promise<OcrExtractionResult> {
  const valid = validateImageDataUrl(imageDataUrl);
  if (!valid.valid || !valid.mimeType || !valid.base64Data) {
    return {
      status: "invalid_input",
      rawText: "",
      sanitizedText: "",
      brandName: null,
      articleNumber: null,
      modelNumber: null,
      sku: null,
      sizeLabel: null,
      serialNumber: null,
      manufacturingInfo: null,
      note: valid.error || "Invalid image upload.",
    };
  }

  const config = getAIConfig();
  if (config.provider === "deterministic" || !config.apiKey) {
    return {
      status: "unavailable",
      rawText: "",
      sanitizedText: "",
      brandName: null,
      articleNumber: null,
      modelNumber: null,
      sku: null,
      sizeLabel: null,
      serialNumber: null,
      manufacturingInfo: null,
      note: "Automated image OCR is unavailable without a configured vision AI key. Enter or edit label text manually below.",
    };
  }

  try {
    let rawText = "";
    const ocrPrompt =
      "Transcribe all visible text, article numbers, model codes, SKUs, size labels, and manufacturing/origin text from this product label or packaging image verbatim.";

    if (config.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
        body: JSON.stringify({
          model: config.model,
          temperature: 0,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: ocrPrompt },
                { type: "image_url", image_url: { url: `data:${valid.mimeType};base64,${valid.base64Data}` } },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`OpenAI OCR ${res.status}`);
      const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      rawText = json.choices?.[0]?.message?.content || "";
    } else if (config.provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: ocrPrompt },
                { inlineData: { mimeType: valid.mimeType, data: valid.base64Data } },
              ],
            },
          ],
          generationConfig: { temperature: 0 },
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`Gemini OCR ${res.status}`);
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }

    const sanitized = redactInvoicePii(rawText);
    const fields = parseStructuredLabelFields(sanitized);
    return {
      status: "extracted",
      rawText: sanitized,
      sanitizedText: sanitized,
      ...fields,
      note: "OCR text extracted; review and correct any misread characters before relying on it.",
    };
  } catch {
    return {
      status: "unavailable",
      rawText: "",
      sanitizedText: "",
      brandName: null,
      articleNumber: null,
      modelNumber: null,
      sku: null,
      sizeLabel: null,
      serialNumber: null,
      manufacturingInfo: null,
      note: "Automated OCR request failed; enter label text manually.",
    };
  }
}
