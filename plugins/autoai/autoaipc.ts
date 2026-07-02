//---------------------[ PLUGIN: AUTOAI / AUTOAIPC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { getAutoAiSettings, setAutoAiPc } from '../../database/autoai.js'

function hasAutoAiProvider(ctx: PluginCtx) {
  return Boolean(String(ctx.config?.autoAi?.apiKey || '').trim() || String(ctx.config?.autoAi?.fallbackUrl || '').trim())
}

const plugin: PluginDef = {
  command: 'autoaipc',
  description: '𝗺𝗲𝗻𝗴𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻 𝗘𝗹𝘆𝗻𝗻 𝗔𝗜 𝗸𝗵𝘂𝘀𝘂𝘀 𝗽𝗿𝗶𝘃𝗮𝘁𝗲 𝗰𝗵𝗮𝘁',
  emoji: '💬',
  category: 'ai',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const value = String(ctx.args[0] || '').toLowerCase()
    if (value === 'on' || value === 'off') {
      if (value === 'on' && !hasAutoAiProvider(ctx)) {
        return ctx.reply(ctx.sock, ctx.jid, '> ❌ ɪꜱɪ `autoAi` ᴅɪ `settings/settings-api.js` ᴀᴛᴀᴜ konfigurasi provider ꜱᴇʙᴇʟᴜᴍ ᴍᴇɴʏᴀʟᴀᴋᴀɴ ᴀᴜᴛᴏᴀɪ.', ctx.msg)
      }
      const enabled = setAutoAiPc(value === 'on')
      return ctx.reply(ctx.sock, ctx.jid, `> 🤖 ᴇʟʏɴɴ ᴀɪ ᴘᴄ: *${enabled ? 'ᴏɴ' : 'ᴏꜰꜰ'}*`, ctx.msg)
    }

    const enabled = getAutoAiSettings().pcEnabled
    const btn = new Button(ctx.sock)
    btn
      .setTitle('💬 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 𝗣𝗥𝗜𝗩𝗔𝗧𝗘')
      .setBody(`ᴀᴜᴛᴏᴀɪ ᴘʀᴏᴠɪᴅᴇʀ: *${hasAutoAiProvider(ctx) ? 'ꜱɪᴀᴘ' : 'ʙᴇʟᴜᴍ ᴅɪᴀᴛᴜʀ'}*
ꜱᴛᴀᴛᴜꜱ ꜱᴀᴀᴛ ɪɴɪ: *${enabled ? 'ᴏɴ' : 'ᴏꜰꜰ'}*

ᴇʟʏɴɴ ᴀɪ ᴀᴋᴀɴ ᴍᴇʀᴇꜱᴘᴏɴ ᴘᴇꜱᴀɴ ɴᴏɴ-ᴄᴏᴍᴍᴀɴᴅ ᴅɪ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ.`)
      .setFooter(ctx.config.botName)
      .addReply('✅ 𝗮𝗸𝘁ɪꜰᴋᴀɴ', `${ctx.prefix}autoaipc on`)
      .addReply('❌ ɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ', `${ctx.prefix}autoaipc off`)
    await btn.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}

export default plugin
