//---------------------[ PLUGIN: GROUP / GETPPGC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'getppgc',
  aliases: ['ppgc', 'getgrouppp'],
  description: '𝗮𝗺𝗯𝗶𝗹 𝗳𝗼𝘁𝗼 𝗽𝗿𝗼𝗳𝗶𝗹 𝗴𝗿𝘂𝗽 𝘀𝗮𝗮𝘁 𝗶𝗻𝗶',
  emoji: '🖼️',
  category: 'group',
  isGroup: true,
  async run(ctx: PluginCtx) {
    await ctx.reactLoading()
    try {
      const metadata = ctx.groupMetadata || await ctx.sock.groupMetadata(ctx.jid)
      const imageUrl = await ctx.sock.profilePictureUrl(ctx.jid, 'image').catch(() => null)
      if (!imageUrl) {
        await ctx.reply(ctx.sock, ctx.jid, 'ɢʀᴜᴘ ɪɴɪ ᴛɪᴅᴀᴋ ᴍᴇᴍɪʟɪᴋɪ ꜰᴏᴛᴏ ᴘʀᴏꜰɪʟ ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴅɪᴀᴋꜱᴇꜱ ʙᴏᴛ.', ctx.msg)
        return
      }

      const btn = new Button(ctx.sock)
      btn.setImage(imageUrl)
      btn.setTitle('🖼️ 𝗳𝗼𝘁𝗼 𝗽𝗿𝗼𝗳𝗶𝗹 𝗴𝗿𝘂𝗽')
      btn.setBody(`*${metadata?.subject || 'ɢʀᴜᴘ ᴡʜᴀᴛꜱᴀᴘᴘ'}*`)
      btn.setFooter(`ᴊɪᴅ: ${ctx.jid}\nᴀɴɢɢᴏᴛᴀ: ${metadata?.participants?.length ?? '-'}\nᴅɪᴀᴍʙɪʟ ʟᴀɴɢꜱᴜɴɢ ᴅᴀʀɪ ᴘʀᴏꜰɪʟᴇᴘɪᴄᴛᴜʀᴇᴜʀʟ ʙᴀɪʟᴇʏꜱ.`)
      btn.addUrl('↗ 𝗯𝘂𝗸𝗮 𝗴𝗮𝗺𝗯𝗮𝗿', imageUrl, false)
      btn.addReply('⌂ 𝗴𝗿𝗼𝘂𝗽 𝗺𝗲𝗻𝘂', `${ctx.prefix}groupmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
