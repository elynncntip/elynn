//---------------------[ PLUGIN: GROUP / SETRULES ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { setRules } from '../../database/groupRules.js'

const plugin: PluginDef = {
  command: 'setrules',
  aliases: ['aturaturan'],
  description: '𝗺𝗲𝗻𝗴𝗮𝘁𝘂𝗿 𝗽𝗲𝗿𝗮𝘁𝘂𝗿𝗮𝗻 𝘀𝗶𝗻𝗴𝗸𝗮𝘁 𝗴𝗿𝘂𝗽',
  emoji: '📜',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const text = ctx.text.trim()
    if (!text) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}setrules Dilarang spam | Saling menghormati\``, ctx.msg)
    if (text.length > 1500) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘᴇʀᴀᴛᴜʀᴀɴ ᴍᴀᴋꜱɪᴍᴀʟ 1500 ᴋᴀʀᴀᴋᴛᴇʀ.', ctx.msg)
    const editor = await ctx.normalizeLid(ctx.sender)
    setRules(ctx.jid, text, editor)
    await ctx.reply(ctx.sock, ctx.jid, `> ✅ ᴘᴇʀᴀᴛᴜʀᴀɴ ɢʀᴜᴘ ᴅɪꜱɪᴍᴘᴀɴ. ʟɪʜᴀᴛ ᴅᴇɴɢᴀɴ \`${ctx.prefix}rules\`.`, ctx.msg)
  }
}

export default plugin
