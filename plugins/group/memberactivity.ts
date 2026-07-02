//---------------------[ PLUGIN: GROUP / MEMBERACTIVITY ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { getGroupActivity } from '../../database/groupActivity.js'

const plugin: PluginDef = {
  command: 'memberactivity',
  aliases: ['topaktif'],
  description: '𝗽𝗲𝗿𝗶𝗻𝗴𝗸𝗮𝘁 𝗺𝗲𝗺𝗯𝗲𝗿 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝗽𝗲𝘀𝗮𝗻 𝘆𝗮𝗻𝗴 𝘁𝗲𝗿𝗰𝗮𝘁𝗮𝘁',
  emoji: '📈',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const meta = ctx.groupMetadata || await ctx.sock.groupMetadata(ctx.jid)
    const current = new Set(await Promise.all((meta.participants || []).map((p: any) => ctx.normalizeLid(p.id || p.phoneNumber || p.pn || p.lid))))
    const activity = getGroupActivity(ctx.jid)
    const top = Object.entries(activity)
      .filter(([jid]) => current.has(jid))
      .sort(([, a]: any, [, b]: any) => (b.count || 0) - (a.count || 0))
      .slice(0, 10)

    if (!top.length) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʙᴇʟᴜᴍ ᴀᴅᴀ ᴀᴋᴛɪᴠɪᴛᴀꜱ ʏᴀɴɢ ᴛᴇʀᴄᴀᴛᴀᴛ ꜱᴇᴊᴀᴋ ꜰɪᴛᴜʀ ɪɴɪ ᴀᴋᴛɪꜰ.', ctx.msg)
    const medals = ['🥇', '🥈', '🥉']
    const text = top.map(([jid, data]: any, i) => `${medals[i] || `${i + 1}.`} @${jid.split('@')[0]} — *${data.count} pesan*`).join('\n')
    await ctx.sock.sendMessage(ctx.jid, {
      text: `*📈 ᴍᴇᴍʙᴇʀ ᴛᴇʀᴀᴋᴛɪꜰ*\n${text}\n\n> ᴅᴀᴛᴀ ᴅɪʜɪᴛᴜɴɢ ꜱᴇᴊᴀᴋ ᴛʀᴀᴄᴋᴇʀ ᴅɪᴀᴋᴛɪꜰᴋᴀɴ, ʙᴜᴋᴀɴ ʜɪꜱᴛᴏʀɪ ʟᴀᴍᴀ.`,
      mentions: top.map(([jid]) => jid)
    }, { quoted: ctx.msg })
  }
}

export default plugin
