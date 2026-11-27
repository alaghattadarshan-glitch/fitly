/**
 * FITLY Server-Side AI Provider Abstraction
 *
 * Configurable LLM gateway supporting OpenAI, Gemini, Anthropic, and a
 * deterministic rule-based fallback when no external API key is configured.
 *
 * Security & Safety Invariants:
 *  - Server-side only (throws if imported/called in browser).
 *  - Never exposes API keys to client bundles.
 *  - Never sends PII (names, emails, raw user IDs) to external providers.
 *  - Validates all AI JSON responses against strict schemas.
 *  - Gracefully falls back on provider errors or timeouts.
 */

import { aiRepository } from "@/lib/db/repositories/aiRepository";

export type AIProviderName = "openai" | "gemini" | "anthropic" | "deterministic";

export interface AIConfig {
  provider: AIProviderName;
  apiKey: string | null;
  model: string;
}

export interface AIStructuredRequest<T> {
  analysisType:
    | "size_chart_extraction"
    | "fit_explanation"
    | "cross_brand_comparison"
    | "smart_product_analysis"
    | "fit_feedback_intelligence";
  systemPrompt: string;
  userPrompt: string;
  validate: (raw: unknown) => T | null;
  fallback: () => T;
}

export interface AIStructuredResponse<T> {
  data: T;
  provider: AIProviderName;
  model: string;
  usedFallback: boolean;
  latencyMs: number;
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: AI provider cannot be invoked in client bundles.");
  }
}

export function getAIConfig(): AIConfig {
  assertServerOnly();
  const explicitProvider = (process.env.AI_PROVIDER || "").toLowerCase();

  const openaiKey = process.env.OPENAI_API_KEY || (explicitProvider === "openai" ? process.env.AI_API_KEY : undefined);
  const geminiKey = process.env.GEMINI_API_KEY || (explicitProvider === "gemini" ? process.env.AI_API_KEY : undefined);
  const anthropicKey =
    process.env.ANTHROPIC_API_KEY || (explicitProvider === "anthropic" ? process.env.AI_API_KEY : undefined);

  if ((explicitProvider === "openai" || (!explicitProvider && openaiKey)) && openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      model: process.env.AI_MODEL || "gpt-4o-mini",
    };
  }
  if ((explicitProvider === "gemini" || (!explicitProvider && geminiKey)) && geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      model: process.env.AI_MODEL || "gemini-2.0-flash",
    };
  }
  if ((explicitProvider === "anthropic" || (!explicitProvider && anthropicKey)) && anthropicKey) {
    return {
      provider: "anthropic",
      apiKey: anthropicKey,
      model: process.env.AI_MODEL || "claude-3-5-haiku-latest",
    };
  }

  return {
    provider: "deterministic",
    apiKey: null,
    model: "fitly-deterministic-v1",
  };
}

async function callOpenAI(apiKey: string, model: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
  const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return json.choices?.[0]?.message?.content || "";
}

async function callGemini(apiKey: string, model: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return json.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

async function callAnthropic(apiKey: string, model: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      temperature: 0.1,
      system: `${systemPrompt}\nRespond ONLY with valid JSON.`,
      messages: [{ role: "user", content: userPrompt }],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`Anthropic API error: ${res.status}`);
  const json = (await res.json()) as { content?: Array<{ text?: string }> };
  return json.content?.[0]?.text || "";
}

function parseJsonSafely(text: string): unknown {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  return JSON.parse(candidate);
}

/**
 * Executes a structured AI analysis with strict schema validation and graceful fallback.
 */
export async function runStructuredAI<T>(req: AIStructuredRequest<T>): Promise<AIStructuredResponse<T>> {
  assertServerOnly();
  const start = Date.now();
  const config = getAIConfig();

  if (config.provider === "deterministic" || !config.apiKey) {
    const data = req.fallback();
    const latencyMs = Date.now() - start;
    await aiRepository.logAnalysis({
      analysis_type: req.analysisType,
      provider: config.provider,
      model: config.model,
      used_fallback: true,
      status: "fallback",
      latency_ms: latencyMs,
    });
    return { data, provider: "deterministic", model: config.model, usedFallback: true, latencyMs };
  }

  try {
    let rawText = "";
    if (config.provider === "openai") {
      rawText = await callOpenAI(config.apiKey, config.model, req.systemPrompt, req.userPrompt);
    } else if (config.provider === "gemini") {
      rawText = await callGemini(config.apiKey, config.model, req.systemPrompt, req.userPrompt);
    } else if (config.provider === "anthropic") {
      rawText = await callAnthropic(config.apiKey, config.model, req.systemPrompt, req.userPrompt);
    }

    const parsed = parseJsonSafely(rawText);
    const validated = req.validate(parsed);
    if (!validated) {
      throw new Error("AI response failed strict schema validation");
    }

    const latencyMs = Date.now() - start;
    await aiRepository.logAnalysis({
      analysis_type: req.analysisType,
      provider: config.provider,
      model: config.model,
      used_fallback: false,
      status: "success",
      latency_ms: latencyMs,
    });

    return {
      data: validated,
      provider: config.provider,
      model: config.model,
      usedFallback: false,
      latencyMs,
    };
  } catch {
    const data = req.fallback();
    const latencyMs = Date.now() - start;
    await aiRepository.logAnalysis({
      analysis_type: req.analysisType,
      provider: config.provider,
      model: config.model,
      used_fallback: true,
      status: "fallback",
      latency_ms: latencyMs,
    });
    return {
      data,
      provider: config.provider,
      model: config.model,
      usedFallback: true,
      latencyMs,
    };
  }
}
