/**
 * Sender for the notify-lead Edge Function: new lead → Telegram message to the company chat.
 * Pure function (env + fetch are passed in) so it can be unit-tested without Deno or the network.
 *
 * Secrets are read from the function environment only (Dashboard → Edge Functions → Secrets):
 *   TELEGRAM_BOT_TOKEN  — token from @BotFather
 *   TELEGRAM_CHAT_ID    — your chat id (a number; a group id is negative)
 */

export type Lead = {
  id?: string
  name?: string | null
  phone?: string | null
  description?: string | null
  callback_time?: string | null
  source?: string | null
}

export type Env = Record<string, string | undefined>
export type FetchLike = (url: string, init: RequestInit) => Promise<Response>

export type SendResult =
  | { channel: string; configured: false }
  | { channel: string; configured: true; id?: string }

/** Free-form text inside the message: keep it readable and bounded. */
export function clip(value: unknown, max: number): string {
  const s = String(value ?? '').replace(/\r\n?/g, '\n').trim()
  return s.length > max ? `${s.slice(0, max - 1)}…` : s
}

export function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function buildTelegramText(lead: Lead): string {
  let text = '🔔 <b>Nový dopyt z ukstav.sk</b>\n\n'
  text += `👤 <b>Meno:</b> ${escapeHtml(clip(lead.name, 120))}\n`
  text += `📞 <b>Telefón:</b> <code>${escapeHtml(clip(lead.phone, 40))}</code>\n`
  const desc = clip(lead.description, 800)
  if (desc) text += `📝 <b>Popis:</b>\n${escapeHtml(desc)}\n`
  const cb = clip(lead.callback_time, 40)
  if (cb) text += `⏰ <b>Čas volania:</b> ${escapeHtml(cb)}\n`
  return text
}

export async function sendTelegram(env: Env, lead: Lead, f: FetchLike = fetch): Promise<SendResult> {
  const token = env.TELEGRAM_BOT_TOKEN
  const chatId = env.TELEGRAM_CHAT_ID
  if (!token || !chatId) return { channel: 'telegram', configured: false }

  const res = await f(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: buildTelegramText(lead), parse_mode: 'HTML' }),
  })
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string }
  if (!res.ok || !json.ok) throw new Error(`Telegram ${res.status}: ${clip(json.description || 'error', 200)}`)
  return { channel: 'telegram', configured: true }
}
