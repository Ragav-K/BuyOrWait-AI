import fs from 'fs';
import path from 'path';

// Thin wrapper around Groq's OpenAI-compatible chat completions API, used for the two
// evidence-extraction tasks the spec requires (blank-amount images, event-amending messages).
// Tracks token usage as it goes so usage_report.md reflects the real run, not an estimate.

const API_URL = 'https://api.groq.com/openai/v1/chat/completions';
// Model availability varies per Groq account/key; confirmed reachable for this key via
// GET /openai/v1/models before hardcoding. qwen3.8-27b over openai/gpt-oss-120b specifically:
// the gpt-oss models emit large hidden "reasoning" tokens by default even for a one-line JSON
// answer (~180 tokens for a 2-word reply), which blew through this key's free-tier 8000 TPM
// limit almost immediately; qwen answers directly with no reasoning trace.
// No vision-capable model was available on this key at all (the current ones are gated, the
// older ones decommissioned) — see extractJsonFromImage below for the fallback.
const TEXT_MODEL = 'qwen/qwen3.8-27b';
const VISION_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';

export const MODELS_USED = { text: TEXT_MODEL, vision: VISION_MODEL };

export interface UsageTotals {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  byModel: Record<string, { calls: number; inputTokens: number; outputTokens: number }>;
}

export class UsageTracker {
  totals: UsageTotals = { calls: 0, inputTokens: 0, outputTokens: 0, byModel: {} };
  record(model: string, inputTokens: number, outputTokens: number) {
    this.totals.calls += 1;
    this.totals.inputTokens += inputTokens || 0;
    this.totals.outputTokens += outputTokens || 0;
    const m = this.totals.byModel[model] || { calls: 0, inputTokens: 0, outputTokens: 0 };
    m.calls += 1;
    m.inputTokens += inputTokens || 0;
    m.outputTokens += outputTokens || 0;
    this.totals.byModel[model] = m;
  }
}

export function hasApiKey(): boolean {
  const key = process.env.GROQ_API_KEY;
  return Boolean(key && key !== 'YOUR_GROQ_API_KEY');
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function chatJson(tracker: UsageTracker, model: string, messages: any[]): Promise<any | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key || key === 'YOUR_GROQ_API_KEY') return null;
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages,
          response_format: { type: 'json_object' },
          temperature: 0,
        }),
      });
      if (res.status === 429) {
        const body = await res.text();
        const waitMs = Number(body.match(/try again in ([\d.]+)s/)?.[1]) * 1000 || 2000;
        await sleep(Math.min(waitMs, 10000) + 200);
        continue;
      }
      if (!res.ok) {
        console.warn(`Groq API error ${res.status}: ${await res.text()}`);
        return null;
      }
      const data: any = await res.json();
      tracker.record(model, data.usage?.prompt_tokens ?? 0, data.usage?.completion_tokens ?? 0);
      const content = data.choices?.[0]?.message?.content;
      return content ? JSON.parse(content) : null;
    }
    console.warn(`Groq API: gave up after repeated rate limiting on ${model}`);
    return null;
  } catch (err) {
    console.warn('Groq call failed:', (err as any)?.message || err);
    return null;
  }
}

export async function extractJsonFromText(tracker: UsageTracker, prompt: string): Promise<any | null> {
  return chatJson(tracker, TEXT_MODEL, [{ role: 'user', content: prompt }]);
}

export async function extractJsonFromImage(tracker: UsageTracker, prompt: string, imagePath: string): Promise<any | null> {
  const base64 = fs.readFileSync(imagePath).toString('base64');
  return chatJson(tracker, VISION_MODEL, [
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:image/png;base64,${base64}` } },
      ],
    },
  ]);
}

// Simple on-disk cache so re-running the solver never re-bills for the same evidence.
export class JsonCache<T> {
  private data: Record<string, T> = {};
  constructor(private filePath: string) {
    if (fs.existsSync(filePath)) {
      try {
        this.data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      } catch {
        this.data = {};
      }
    }
  }
  get(key: string): T | undefined {
    return this.data[key];
  }
  set(key: string, value: T) {
    this.data[key] = value;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }
}
