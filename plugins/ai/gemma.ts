//---------------------[ PLUGIN: AI / GEMMA ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getGemmaSession, setGemmaSession } from '../../database/gemma.js'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

const plugin: PluginDef = {
  command: 'gemma',
  aliases: ['google-gemma'],
  description: '𝗯𝗲𝗿𝗰𝗮𝗸𝗮𝗽 𝗱𝗲𝗻𝗴𝗮𝗻 𝗚𝗼𝗼𝗴𝗹𝗲 𝗚𝗲𝗺𝗺𝗮 𝗺𝗲𝗹𝗮𝗹𝘂𝗶 𝘀𝗲𝘀𝗶 𝗽𝗲𝗿 𝗽𝗲𝗻𝗴𝗴𝘂𝗻𝗮',
  emoji: '🧠',
  category: 'ai',
  cooldown: 4000,
  async run(ctx: PluginCtx) {
    if (!ctx.text.trim()) {
      await ctx.reply(ctx.sock, ctx.jid,
        `🧠 *ɢᴏᴏɢʟᴇ ɢᴇᴍᴍᴀ*

` +
        `ᴄᴏɴᴛᴏʜ: *${ctx.prefix}gemma jelaskan event loop Node.js*
` +
        `ʀᴇꜱᴇᴛ: *${ctx.prefix}resetgemma*`, ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const sessionId = getGemmaSession(ctx.sender)
      const name = String(ctx.msg.pushName || ctx.sender.split('@')[0] || 'User')
      const base = String(ctx.config?.ikyy?.apiBase || 'https://api.ikyyxd.my.id').replace(/\/$/, '')
      const params: Record<string, string> = {
        text: sessionId ? ctx.text.trim() : `Nama saya ${name}. ${ctx.text.trim()}`
      }
      if (sessionId) params.sessionId = sessionId
      const response = await ctx.axios.get(`${base}/ai/google-gemma`, { params, timeout: 120000 })
      const data = response.data
      if (!data?.status || !data?.result) throw new Error(data?.message || 'Gemma tidak mengembalikan jawaban')
      if (data.sessionId) setGemmaSession(ctx.sender, data.sessionId, name)
      const answer = String(data.result).replace(/^thought\s*/i, '').trim()
      await ctx.reply(ctx.sock, ctx.jid, `🧠 *ɢᴇᴍᴍᴀ ᴀɪ*

${answer}

> ʀᴇꜱᴇᴛ: ${ctx.prefix}resetgemma`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴇᴍᴍᴀ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
