//---------------------[ PLUGIN: AUTOAI / AUTOAIGC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { getAutoAiSettings, setAutoAiGroup } from '../../database/autoai.js'

function hasAutoAiProvider(ctx: PluginCtx) {
  return Boolean(String(ctx.config?.autoAi?.apiKey || '').trim() || String(ctx.config?.autoAi?.fallbackUrl || '').trim())
}

const plugin: PluginDef = {
  command: 'autoaigc',
  description: '𝗺𝗲𝗻𝗴𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻 𝗘𝗹𝘆𝗻𝗻 𝗔𝗜 𝗽𝗮𝗱𝗮 𝗴𝗿𝘂𝗽 𝗶𝗻𝗶',
  emoji: '👥',
  category: 'ai',
  isGroup: true,
  isAdmin: true,

  async run(ctx: PluginCtx) {
    const value = String(ctx.args[0] || '').toLowerCase()
    if (value === 'on' || value === 'off') {
      if (value === 'on' && !hasAutoAiProvider(ctx)) {
        return ctx.reply(ctx.sock, ctx.jid, '> ❌ ɪꜱɪ `autoAi` ᴅɪ `settings/settings-api.js` ᴀᴛᴀᴜ konfigurasi provider ꜱᴇʙᴇʟᴜᴍ ᴍᴇɴʏᴀʟᴀᴋᴀɴ ᴀᴜᴛᴏᴀɪ.', ctx.msg)
      }
      const enabled = setAutoAiGroup(ctx.jid, value === 'on')
      return ctx.reply(ctx.sock, ctx.jid, `> 🤖 ᴇʟʏɴɴ ᴀɪ ɢʀᴏᴜᴘ: *${enabled ? 'ᴏɴ' : 'ᴏꜰꜰ'}*`, ctx.msg)
    }

    const enabled = Boolean(getAutoAiSettings().groups?.[ctx.jid])
    const btn = new Button(ctx.sock)
    btn
      .setTitle('👥 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 𝗚𝗥𝗢𝗨𝗣')
      .setBody(`ᴀᴜᴛᴏᴀɪ ᴘʀᴏᴠɪᴅᴇʀ: *${hasAutoAiProvider(ctx) ? 'ꜱɪᴀᴘ' : 'ʙᴇʟᴜᴍ ᴅɪᴀᴛᴜʀ'}*
ꜱᴛᴀᴛᴜꜱ ɢʀᴜᴘ ɪɴɪ: *${enabled ? 'ᴏɴ' : 'ᴏꜰꜰ'}*

ꜱᴇᴍᴜᴀ ᴀɴɢɢᴏᴛᴀ ɢʀᴜᴘ ʙᴇʀʙᴀɢɪ ꜱᴀᴛᴜ ʀɪᴡᴀʏᴀᴛ ᴘᴇʀᴄᴀᴋᴀᴘᴀɴ.`)
      .setFooter(ctx.config.botName)
      .addReply('✅ 𝗮𝗸𝘁ɪꜰᴋᴀɴ', `${ctx.prefix}autoaigc on`)
      .addReply('❌ ɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ', `${ctx.prefix}autoaigc off`)
    await btn.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}

export default plugin
