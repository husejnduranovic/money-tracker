import Anthropic from '@anthropic-ai/sdk';
import { env } from '../env.js';

/** The connection to Claude, or null without a key. Then AI is off and the manual form still works. */
export const ANTHROPIC = Symbol('ANTHROPIC');
export type AnthropicClient = Pick<Anthropic, 'messages'> | null;

export function createAnthropic(): AnthropicClient {
  if (!env.ANTHROPIC_API_KEY) return null;
  return new Anthropic({
    apiKey: env.ANTHROPIC_API_KEY,
    maxRetries: 1, // only when the service is busy or the connection breaks
    timeout: 20_000,
    logLevel: 'off', // its log could contain what users wrote
  });
}
