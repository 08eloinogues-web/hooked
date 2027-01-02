import Anthropic from '@anthropic-ai/sdk'
import type { AiClient } from '../ai'
/** Claude en servidor. La clave nunca llega al navegador. */
export function anthropicClient(model = process.env.DRESSUP_MODEL || 'claude-opus-5-6'): AiClient {
  const client = new Anthropic({ timeout: 90_000, maxRetries: 2 })
  return {
    async json({ system, messages, image, schema, effort }) {
      const msgs = messages.map((m, i) => (image && i === messages.length - 1 ? { role: m.role, content: [{ type: 'image' as const, source: { type: 'base64' as const, media_type: image.mime as 'image/jpeg', data: image.base64 } }, { type: 'text' as const, text: m.content }] } : m))
      const r = await client.beta.messages.create({ model, max_tokens: 16000, system, messages: msgs, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort, format: { type: 'json_schema', schema } } })
      if (r.stop_reason !== 'end_turn') throw new Error(`respuesta no utilizable (${r.stop_reason})`)
      return JSON.parse(r.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join(''))
    },
  }
}
