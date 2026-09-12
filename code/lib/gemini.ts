import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

// Thin wrapper around the Gemini calls the solver makes for the two evidence-extraction
// tasks the spec requires (blank-amount images, event-amending messages). Tracks token
// usage as it goes so usage_report.md can be generated from real numbers, not estimates.

const MODEL = 'gemini-flash-latest';

export interface UsageTotals {
  calls: number;
  inputTokens: number;
  outputTokens: number;
}

export class GeminiUsageTracker {
  totals: UsageTotals = { calls: 0, inputTokens: 0, outputTokens: 0 };
  record(inputTokens: number, outputTokens: number) {
    this.totals.calls += 1;
    this.totals.inputTokens += inputTokens || 0;
    this.totals.outputTokens += outputTokens || 0;
  }
}

let client: GoogleGenAI | null = null;
export function getClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  if (!client) client = new GoogleGenAI({ apiKey: key });
  return client;
}

export async function callJson(
  tracker: GeminiUsageTracker,
  contents: any
): Promise<any | null> {
  const ai = getClient();
  if (!ai) return null;
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: { responseMimeType: 'application/json' },
    });
    const usage = (response as any).usageMetadata;
    tracker.record(usage?.promptTokenCount ?? 0, usage?.candidatesTokenCount ?? 0);
    if (!response.text) return null;
    return JSON.parse(response.text);
  } catch (err) {
    console.warn('Gemini call failed:', (err as any)?.message || err);
    return null;
  }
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
