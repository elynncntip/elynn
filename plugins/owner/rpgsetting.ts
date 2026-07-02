//---------------------[ PLUGIN: OWNER / RPGSETTING ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { isRpgEnabled, setRpgEnabled } from '../../database/rpgSettings.js'

const plugin: PluginDef = {
  command: 'rpgsetting',
  aliases: ['rpgon', 'rpgoff'],
  description: '𝗺𝗲𝗻𝘆𝗮𝗹𝗮𝗸𝗮𝗻 𝗮𝘁𝗮𝘂 𝗺𝗲𝗺𝗮𝘁𝗶𝗸𝗮𝗻 𝘀𝗲𝗹𝘂𝗿𝘂𝗵 𝗥𝗣𝗚',
  emoji: '🎮', category: 'owner', isOwner: true, ignoreFeatureBan: true,
  async run(ctx: PluginCtx) {
    let action = String(ctx.args[0] || '').toLowerCase()
    if (ctx.cmd === 'rpgon') action = 'on'
    if (ctx.cmd === 'rpgoff') action = 'off'
    if (['on','off'].includes(action)) {
      const enabled = setRpgEnabled(action === 'on', await ctx.normalizeLid(ctx.sender))
      return ctx.reply(ctx.sock, ctx.jid, `> 🎮 ʀᴘɢ ꜱᴇᴋᴀʀᴀɴɢ *${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}*.`, ctx.msg)
    }
    const btn = new Button(ctx.sock)
    btn.setTitle('🎮 𝗥𝗣𝗚 𝗚𝗟𝗢𝗕𝗔𝗟').setBody(`ꜱᴛᴀᴛᴜꜱ: *${isRpgEnabled() ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}*\n> ʙᴇʀʟᴀᴋᴜ ᴜɴᴛᴜᴋ ꜱᴇʟᴜʀᴜʜ ᴄᴏᴍᴍᴀɴᴅ ᴋᴀᴛᴇɢᴏʀɪ ʀᴘɢ.`).setFooter(ctx.config.botName)
    btn.addReply('✅ 𝗡𝘆𝗮𝗹𝗮𝗸𝗮𝗻', `${ctx.prefix}rpgsetting on`)
    btn.addReply('❌ 𝗠𝗮𝘁𝗶𝗸𝗮𝗻', `${ctx.prefix}rpgsetting off`)
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}
export default plugin
