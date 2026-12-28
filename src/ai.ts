import { Look, TOOLS } from './look.ts';
import { INSTRUCTIONS, SCHEMA } from './prompt.ts';

type Item = { type: string; name?: string; arguments?: string; call_id?: string; content?: { type: string; text?: string }[] };

export type AiSettings = { url: string; key: string; model: string; effort: string };

export function settings(env: NodeJS.ProcessEnv): AiSettings | null {
  const key = env.OPENAI_API_KEY || env.AI_KEY;
  if (!key) return null;
  return {
    key,
    url: (env.AI_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    model: env.AI_MODEL || 'gpt-6-luna',
    effort: env.AI_EFFORT || 'high',
  };
}

const TURNS = 30;

// Asks the AI, lets it look around as often as it needs, and returns its final answer as text
export async function ask(ai: AiSettings, look: Look, message: string): Promise<string> {
  const input: unknown[] = [{ role: 'user', content: message }];
  for (let turn = 1; turn <= TURNS; turn++) {
    const output = await call(ai, input, turn === TURNS);
    const calls = output.filter((item) => item.type === 'function_call');
    if (!calls.length) return output.flatMap((item) => item.content ?? []).map((part) => part.text ?? '').join('');
    input.push(...output);
    for (const { name, arguments: json, call_id } of calls) {
      let result: string;
      try {
        result = look.use(name ?? '', JSON.parse(json || '{}'));
      } catch {
        result = "Those inputs aren't valid JSON";
      }
      input.push({ type: 'function_call_output', call_id, output: result });
    }
  }
  throw new Error("The AI didn't finish");
}

async function call(ai: AiSettings, input: unknown[], last: boolean): Promise<Item[]> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${ai.url}/responses`, {
      method: 'POST',
      headers: { authorization: `Bearer ${ai.key}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(600_000),
      body: JSON.stringify({
        model: ai.model,
        instructions: INSTRUCTIONS,
        input,
        tools: TOOLS,
        tool_choice: last ? 'none' : 'auto',
        reasoning: { effort: ai.effort },
        text: { format: { type: 'json_schema', name: 'review', schema: SCHEMA, strict: true } },
      }),
    });
    if (response.ok) return ((await response.json()) as { output: Item[] }).output;
    const again = response.status === 429 || response.status >= 500;
    if (!again || attempt === 4) throw new Error(`The AI service answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
    await new Promise((done) => setTimeout(done, 2 ** attempt * 1000));
  }
}
