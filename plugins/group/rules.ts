//---------------------[ PLUGIN: GROUP / RULES ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { getRules } from '../../database/groupRules.js'

const plugin: PluginDef = {
  command: 'rules',
  aliases: ['aturan'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗽𝗶𝗹𝗸𝗮𝗻 𝗽𝗲𝗿𝗮𝘁𝘂𝗿𝗮𝗻 𝗴𝗿𝘂𝗽',
  emoji: '📜',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const rules = getRules(ctx.jid)
    if (!rules) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴘᴇʀᴀᴛᴜʀᴀɴ ʙᴇʟᴜᴍ ᴅɪᴀᴛᴜʀ. ᴀᴅᴍɪɴ ᴅᴀᴘᴀᴛ ᴍᴇᴍᴀᴋᴀɪ \`${ctx.prefix}setrules\`.`, ctx.msg)
    const items = String(rules.text).split('|').map((x: string) => x.trim()).filter(Boolean)
    const body = items.length > 1 ? items.map((x: string, i: number) => `${i + 1}. ${x}`).join('\n') : rules.text
    await ctx.sock.sendMessage(ctx.jid, {
      text: `*📜 ᴘᴇʀᴀᴛᴜʀᴀɴ ɢʀᴜᴘ*\n${body}\n\n> ᴛᴇʀᴀᴋʜɪʀ ᴅɪᴘᴇʀʙᴀʀᴜɪ ${new Date(rules.updatedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} ᴡɪʙ.`
    }, { quoted: ctx.msg })
  }
}

export default plugin
