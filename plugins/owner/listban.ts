//---------------------[ PLUGIN: OWNER / LISTBAN ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { listAllFeatureBans } from '../../database/featureBan.js'

const plugin: PluginDef = {
  command: 'listban', aliases: ['banlist'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗳𝗶𝘁𝘂𝗿 𝘆𝗮𝗻𝗴 𝘀𝗲𝗱𝗮𝗻𝗴 𝗱𝗶𝗯𝗹𝗼𝗸𝗶𝗿',
  emoji: '📋', category: 'owner', ignoreFeatureBan: true,
  async run(ctx: PluginCtx) {
    if (!ctx.isOwnerMsg && !ctx.isGroup(ctx.jid)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋʜᴜꜱᴜꜱ ᴏᴡɴᴇʀ ᴀᴛᴀᴜ ᴀᴅᴍɪɴ ɢʀᴜᴘ.', ctx.msg)
    if (ctx.isGroup(ctx.jid) && !ctx.isOwnerMsg) {
      const info = await ctx.getGroupAdminInfo(); if (!info?.isSenderAdmin) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋʜᴜꜱᴜꜱ ᴀᴅᴍɪɴ ɢʀᴜᴘ.', ctx.msg)
    }
    const data = listAllFeatureBans(ctx.isGroup(ctx.jid) ? ctx.jid : '')
    const global = data.global.map((x:any,i:number)=>`${i+1}. \`${ctx.prefix}${x.command}\``).join('\n') || '_kosong_'
    const group = data.group.map((x:any,i:number)=>`${i+1}. \`${ctx.prefix}${x.command}\``).join('\n') || '_kosong_'
    await ctx.reply(ctx.sock, ctx.jid, `*📋 ꜰɪᴛᴜʀ ᴅɪʙʟᴏᴋɪʀ*\n\n*ɢʟᴏʙᴀʟ*\n${global}\n\n*ɢʀᴜᴘ ɪɴɪ*\n${group}\n> ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}delban\` ᴜɴᴛᴜᴋ ᴍᴇᴍʙᴜᴋᴀ ᴋᴇᴍʙᴀʟɪ.`, ctx.msg)
  }
}
export default plugin
