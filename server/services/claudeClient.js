// Shared Anthropic client + helpers used by the topic engine and AI feedback.
import Anthropic from '@anthropic-ai/sdk';

export const MODEL = 'claude-opus-5-5';

let client = null;
export function getClient() {
  if (!client) client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment
  return client;
}

/**
 * Send a request on the beta endpoint with server-side refusal fallbacks enabled,
 * resuming automatically if a server-tool loop pauses (stop_reason "pause_turn").
 */
export async function createWithFallback({ system, messages, tools, maxTokens = 16000, effort = 'medium' }) {
  const anthropic = getClient();
  const convo = [...messages];
  let response;
  for (let i = 0; i < 5; i++) {
    response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort },
      system,
      messages: convo,
      ...(tools ? { tools } : {}),
    });
    if (response.stop_reason !== 'pause_turn') break;
    // Resume: append the paused turn unchanged and ask again.
    convo.push({ role: 'assistant', content: response.content });
  }
  if (response.stop_reason === 'refusal') {
    throw new Error(`Claude declined the request (${response.stop_details?.category ?? 'unknown'})`);
  }
  return response;
}

/** Join all text blocks of a response. */
export function responseText(response) {
  return response.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
}

/** Find and parse the last JSON object in a block of text. */
export function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('No JSON found in Claude response');
  return JSON.parse(body.slice(start, end + 1));
}

export function describeError(err) {
  if (err instanceof Anthropic.AuthenticationError) return 'Invalid Anthropic API key';
  if (err instanceof Anthropic.RateLimitError) return 'Anthropic rate limit reached';
  if (err instanceof Anthropic.APIError) return `Anthropic API error ${err.status ?? ''}`.trim();
  return err.message;
}
