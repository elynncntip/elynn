//---------------------[ PLUGIN: AI / SURFSENSE ] -----------------------\
// Adapted from the IkyyExecutive SurfSense snippet. IP spoofing and cookie spoofing were intentionally removed.

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getSurfSenseHistory, setSurfSenseHistory } from '../../database/surfsense.js'

type ChatMessage = { role: 'user' | 'assistant'; content: string }

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

function parseSse(raw: string) {
  let answer = ''
  for (const line of String(raw || '').split(/\r?\n/)) {
    const clean = line.trim()
    if (!clean.startsWith('data:')) continue
    const payload = clean.replace(/^data:\s*/, '').trim()
    if (!payload || payload === '[DONE]') continue
    try {
      const event = JSON.parse(payload)
      if (event?.type === 'text-delta' && event?.delta) answer += String(event.delta)
      else if (event?.choices?.[0]?.delta?.content) answer += String(event.choices[0].delta.content)
    } catch {}
  }
  return answer.trim()
}

function extractAnswer(data: any): string {
  if (typeof data === 'string') {
    if (data.includes('data:')) return parseSse(data)
    try { return extractAnswer(JSON.parse(data)) } catch { return data.trim() }
  }
  return String(
    data?.choices?.[0]?.message?.content ||
    data?.choices?.[0]?.text ||
    data?.content || data?.message || data?.response ||
    data?.result || data?.text || data?.answer || ''
  ).trim()
}

const plugin: PluginDef = {
  command: 'surfsense',
  aliases: ['surfai'],
  description: '𝗯𝗲𝗿𝗰𝗮𝗸𝗮𝗽 𝗱𝗲𝗻𝗴𝗮𝗻 𝗦𝘂𝗿𝗳𝗦𝗲𝗻𝘀𝗲 𝗱𝗮𝗹𝗮𝗺 𝘀𝗲𝘀𝗶 𝗽𝗲𝗿 𝗽𝗲𝗻𝗴𝗴𝘂𝗻𝗮',
  emoji: '🌊',
  category: 'ai',
  cooldown: 5000,
  async run(ctx: PluginCtx) {
    const prompt = ctx.text.trim()
    if (!prompt) {
      await ctx.reply(ctx.sock, ctx.jid,
        `🌊 *ꜱᴜʀꜰꜱᴇɴꜱᴇ ᴀɪ*

` +
        `ᴄᴏɴᴛᴏʜ: *${ctx.prefix}surfsense jelaskan closure JavaScript*
` +
        `ʀᴇꜱᴇᴛ: *${ctx.prefix}resetsurfsense*`, ctx.msg)
      return
    }

    const cfg = ctx.config?.surfsense || {}
    const base = String(cfg.apiBase || 'https://api.surfsense.com/api/v1/public/anon-chat').replace(/\/$/, '')
    const messages: ChatMessage[] = [
      ...getSurfSenseHistory(ctx.sender),
      { role: 'user', content: prompt }
    ].slice(-24) as ChatMessage[]

    await ctx.reactLoading()
    try {
      const response = await ctx.axios.post(`${base}/stream`, {
        model_slug: String(cfg.model || 'gpt-5.4-mini-no-login'),
        messages
      }, {
        headers: {
          Origin: 'https://surfsense.com',
          Referer: 'https://surfsense.com/chat',
          Accept: 'text/event-stream, application/json',
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36'
        },
        responseType: 'text',
        timeout: Number(cfg.timeoutMs || 120000),
        transformResponse: [(value: any) => value],
        validateStatus: () => true
      })
      if (response.status < 200 || response.status >= 300) {
        throw new Error(`SurfSense ${response.status}: ${String(response.data || '').slice(0, 300)}`)
      }
      const answer = extractAnswer(response.data)
      if (!answer) throw new Error('SurfSense mengembalikan jawaban kosong')
      setSurfSenseHistory(ctx.sender, [...messages, { role: 'assistant', content: answer }])
      await ctx.reply(ctx.sock, ctx.jid, `🌊 *ꜱᴜʀꜰꜱᴇɴꜱᴇ ᴀɪ*

${answer}`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ꜱᴜʀꜰꜱᴇɴꜱᴇ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
