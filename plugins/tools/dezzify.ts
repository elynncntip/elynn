//---------------------[ PLUGIN: TOOLS / DEZZIFY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

const plugin: PluginDef = {
  command: 'dezzify', aliases: ['reactcode'],
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗸𝗼𝗱𝗲 𝗥𝗲𝗮𝗰𝘁/𝗝𝗦𝗫 𝗱𝗮𝗿𝗶 𝗽𝗿𝗼𝗺𝗽𝘁 𝗱𝗮𝗻 𝗺𝗲𝗻𝗴𝗶𝗿𝗶𝗺𝗸𝗮𝗻 𝗳𝗶𝗹𝗲𝗻𝘆𝗮', emoji: '⚛️', category: 'tools', cooldown: 12000,
  async run(ctx: PluginCtx) {
    const [rawPrompt, rawModel] = String(ctx.text || '').split('|').map(v => v.trim())
    if (!rawPrompt) return ctx.reply(ctx.sock, ctx.jid, `⚛️ *ᴅᴇᴢᴢɪꜰʏ*\n\nᴜꜱᴀɢᴇ: *${ctx.prefix}dezzify prompt|model*\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}dezzify buat dashboard kalkulator animasi*`, ctx.msg)
    const cfg = ctx.config?.instantCoder || {}
    const model = rawModel || cfg.defaultModel || 'gemini-2.5-flash'
    await ctx.reactLoading()
    try {
      const response = await fetch(`${String(cfg.apiBase || 'https://osanseviero-instantcoder.hf.space/api').replace(/\/$/, '')}/generateCode`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: rawPrompt }] })
      })
      if (!response.ok) throw new Error(`Server ${response.status}: ${await response.text()}`)
      const code = await response.text()
      if (!code.trim()) throw new Error('Kode hasil kosong')
      const filename = `Elynn_Dezzify_${Date.now()}.jsx`
      await ctx.sendDocument(ctx.sock, ctx.jid, Buffer.from(code), 'text/jsx', filename, `⚛️ *ᴅᴇᴢᴢɪꜰʏ ʙᴇʀʜᴀꜱɪʟ*\nᴍᴏᴅᴇʟ: *${model}*`, ctx.msg)
    } catch (error: any) { await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴅᴇᴢᴢɪꜰʏ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg) }
    finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
