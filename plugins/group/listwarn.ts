//---------------------[ PLUGIN: GROUP / LISTWARN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'listwarn',
  aliases: ['cekwarn'],
  description: '𝗱𝗮𝗳𝘁𝗮𝗿 𝗺𝗲𝗺𝗯𝗲𝗿 𝗯𝗲𝗿𝗺𝗮𝘀𝗮𝗹𝗮𝗵',
  emoji: '📋',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    const meta = await sock.groupMetadata(jid)
    let text = `**ᴅᴀꜰᴛᴀʀ ᴘᴇʟᴀɴɢɢᴀʀ**\n\n`
    let count = 0
    let rawText = ''
    const mentions: string[] = []

    for (const p of meta.participants) {
      const pid = await ctx.normalizeLid(p.id)
      const u = await ctx.getUser(pid)
      if (u && u.warn > 0) {
        text += `ッ @${pid.split('@')[0]} - ${u.warn}/3 ᴡᴀʀɴ\n`
        rawText += `@${pid.split('@')[0]} - ${u.warn}/3\n`
        mentions.push(pid)
        count++
      }
    }

    if (count === 0) return ctx.reply(sock, jid, '「 ɪɴꜰᴏ 」 ɢʀᴜᴘ ɪɴɪ ʙᴇʀꜱɪʜ ᴅᴀʀɪ ᴘᴇʟᴀɴɢɢᴀʀ.', msg)

    const btn = new Button(sock)
    btn.setTitle('𝗦𝗬𝗦𝗧𝗘𝗠').setBody(text).setFooter('ᴇʟʏɴɴ ᴀɪ')
    btn.addCopy('📋 𝗰𝗼𝗽𝘆 𝗱𝗮𝗳𝘁𝗮𝗿 𝗽𝗲𝗹𝗮𝗻𝗴𝗴𝗮𝗿', rawText)
    await btn.send(jid, { quoted: fakeEventCombo, mentions })
  }
}
export default plugin
