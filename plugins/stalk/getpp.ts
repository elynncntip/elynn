//---------------------[ PLUGIN: STALK / GETPP ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

function manualJid(input: string) {
  let digits = String(input || '').replace(/\D/g, '')
  if (!digits) return null
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`
  if (digits.length < 8 || digits.length > 16) return null
  return `${digits}@s.whatsapp.net`
}

const plugin: PluginDef = {
  command: 'getpp',
  aliases: ['getprofilepic', 'ppuser'],
  description: '𝗮𝗺𝗯𝗶𝗹 𝗳𝗼𝘁𝗼 𝗽𝗿𝗼𝗳𝗶𝗹 𝗼𝗿𝗮𝗻𝗴 𝗺𝗲𝗹𝗮𝗹𝘂𝗶 𝗿𝗲𝗽𝗹𝘆, 𝗺𝗲𝗻𝘁𝗶𝗼𝗻, 𝗮𝘁𝗮𝘂 𝗻𝗼𝗺𝗼𝗿',
  emoji: '👤',
  category: 'stalk',
  async run(ctx: PluginCtx) {
    let target = await ctx.getTargetJid(ctx.msg)
    if (!target && ctx.args[0]) target = manualJid(ctx.args[0])
    if (!target) {
      const btn = new Button(ctx.sock)
      btn.setTitle('👤 𝗴𝗲𝘁 𝗽𝗿𝗼𝗳𝗶𝗹𝗲 𝗽𝗶𝗰𝘁𝘂𝗿𝗲')
      btn.setBody('ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ, ᴍᴇɴᴛɪᴏɴ ᴘᴇɴɢɢᴜɴᴀ, ᴀᴛᴀᴜ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.')
      btn.setFooter(`ᴄᴏɴᴛᴏʜ:\n${ctx.prefix}ɢᴇᴛᴘᴘ @ᴜꜱᴇʀ\n${ctx.prefix}ɢᴇᴛᴘᴘ 628123456789\nʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʟᴀʟᴜ ᴋᴇᴛɪᴋ ${ctx.prefix}ɢᴇᴛᴘᴘ`)
      btn.addReply('⌂ 𝘀𝘁𝗮𝗹𝗸 𝗺𝗲𝗻𝘂', `${ctx.prefix}stalkmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
      return
    }

    target = await ctx.normalizeLid(target)
    const imageUrl = await ctx.sock.profilePictureUrl(target, 'image').catch(() => null)
    if (!imageUrl) {
      await ctx.reply(ctx.sock, ctx.jid, `ꜰᴏᴛᴏ ᴘʀᴏꜰɪʟ @${target.split('@')[0]} ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ, ᴘʀɪᴠᴀᴛ, ᴀᴛᴀᴜ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪᴀᴋꜱᴇꜱ ʙᴏᴛ.`, ctx.msg, { mentions: [target] })
      return
    }

    const btn = new Button(ctx.sock)
    btn.setImage(imageUrl)
    btn.setTitle('👤 𝗳𝗼𝘁𝗼 𝗽𝗿𝗼𝗳𝗶𝗹 𝗽𝗲𝗻𝗴𝗴𝘂𝗻𝗮')
    btn.setBody(`*@${target.split('@')[0]}*`)
    btn.setFooter(`ᴛᴀʀɢᴇᴛ ᴊɪᴅ: ${target}\nꜱᴜᴍʙᴇʀ ᴛᴀʀɢᴇᴛ: ʀᴇᴘʟʏ, ᴍᴇɴᴛɪᴏɴ, ᴀᴛᴀᴜ ɴᴏᴍᴏʀ ᴍᴀɴᴜᴀʟ ʏᴀɴɢ ᴛᴇʟᴀʜ ᴅɪɴᴏʀᴍᴀʟɪꜱᴀꜱɪ.`)
    btn.setContextInfo({ mentionedJid: [target] })
    btn.addUrl('↗ 𝗯𝘂𝗸𝗮 𝗴𝗮𝗺𝗯𝗮𝗿', imageUrl, false)
    btn.addReply('⌂ 𝘀𝘁𝗮𝗹𝗸 𝗺𝗲𝗻𝘂', `${ctx.prefix}stalkmenu`)
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

export default plugin
