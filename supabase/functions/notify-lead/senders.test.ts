// Run:  node --experimental-strip-types --test supabase/functions/notify-lead/senders.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTelegramText, clip, sendTelegram } from './senders.ts'

type Call = { url: string; init: RequestInit }
const okFetch = (payload: unknown, status = 200) => {
  const calls: Call[] = []
  const f = async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return new Response(JSON.stringify(payload), { status })
  }
  return { f, calls }
}
const lead = {
  name: 'Ján Novák',
  phone: '0903 123 456',
  description: 'Rekonštrukcia kúpeľne\nBratislava <b>',
  callback_time: 'po 17:00',
  source: 'contact',
}
const env = { TELEGRAM_BOT_TOKEN: 'BOT-SECRET', TELEGRAM_CHAT_ID: '123456' }

test('clip trims and bounds text', () => {
  assert.equal(clip('  a  ', 10), 'a')
  assert.equal(clip('x'.repeat(50), 10).length, 10)
  assert.equal(clip(null, 10), '')
})

test('buildTelegramText contains the lead data and escapes HTML', () => {
  const t = buildTelegramText(lead)
  assert.match(t, /Ján Novák/)
  assert.match(t, /0903 123 456/)
  assert.match(t, /Rekonštrukcia kúpeľne/)
  assert.match(t, /Čas volania:<\/b> po 17:00/)
  assert.match(t, /&lt;b&gt;/)
  assert.ok(!t.includes('<b>Bratislava'))
})

test('buildTelegramText omits empty optional fields', () => {
  const t = buildTelegramText({ name: 'A B', phone: '0900111222' })
  assert.ok(!/Popis|Čas volania/.test(t))
})

test('Telegram: not configured without token or chat id → no request', async () => {
  const { f, calls } = okFetch({})
  assert.deepEqual(await sendTelegram({}, lead, f), { channel: 'telegram', configured: false })
  assert.deepEqual(await sendTelegram({ TELEGRAM_BOT_TOKEN: 'x' }, lead, f), { channel: 'telegram', configured: false })
  assert.equal(calls.length, 0)
})

test('Telegram: sends to the configured chat via Bot API', async () => {
  const { f, calls } = okFetch({ ok: true })
  assert.deepEqual(await sendTelegram(env, lead, f), { channel: 'telegram', configured: true })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://api.telegram.org/botBOT-SECRET/sendMessage')
  const body = JSON.parse(String(calls[0].init.body))
  assert.equal(body.chat_id, '123456')
  assert.equal(body.parse_mode, 'HTML')
  assert.match(body.text, /Ján Novák/)
})

test('Telegram: API error → throws a readable message without the token', async () => {
  const { f } = okFetch({ ok: false, description: 'Bad Request: chat not found' }, 400)
  await assert.rejects(
    () => sendTelegram(env, lead, f),
    (e: Error) => /Telegram 400: Bad Request: chat not found/.test(e.message) && !e.message.includes('BOT-SECRET'),
  )
})
