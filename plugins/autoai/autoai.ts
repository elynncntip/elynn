//---------------------[ PLUGIN: AUTOAI / AUTOAI ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { getAutoAiSettings, setAutoAiAll } from '../../database/autoai.js'

function hasAutoAiProvider(ctx: PluginCtx) {
  return Boolean(String(ctx.config?.autoAi?.apiKey || '').trim() || String(ctx.config?.autoAi?.fallbackUrl || '').trim())
}

const plugin: PluginDef = {
  command: 'autoai',
  description: '𝗺𝗲𝗻𝗴𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻 𝗘𝗹𝘆𝗻𝗻 𝗔𝗜 𝗣𝗖 𝗱𝗮𝗻 𝗴𝗿𝘂𝗽 𝗮𝗸𝘁𝗶𝗳 𝘀𝗲𝗸𝗮𝗹𝗶𝗴𝘂𝘀',
  emoji: '🤖',
  category: 'ai',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const value = String(ctx.args[0] || '').toLowerCase()
    const groupJid = ctx.isGroup(ctx.jid) ? ctx.jid : ''

    if (value === 'on' || value === 'off') {
      if (value === 'on' && !hasAutoAiProvider(ctx)) {
        return ctx.reply(
          ctx.sock,
          ctx.jid,
          '> ❌ ᴇʟʏɴɴ ᴀɪ ʙᴇʟᴜᴍ ᴅɪᴀᴋᴛɪꜰᴋᴀɴ. ɪꜱɪ `autoAi` ᴅɪ `settings/settings-api.js` ᴀᴛᴀᴜ ꜱᴇᴛ konfigurasi provider ᴅᴜʟᴜ.',
          ctx.msg
        )
      }

      const result = setAutoAiAll(value === 'on', groupJid)
      return ctx.reply(ctx.sock, ctx.jid, `乂 *ᴇʟʏɴɴ ᴀɪ ${value === 'on' ? 'ᴀᴄᴛɪᴠᴇ' : 'ᴅɪꜱᴀʙʟᴇᴅ'}* 🤖

╭─[ ✦ *ꜱᴛᴀᴛᴜꜱ* ]
│ ⬡ ᴘʀɪᴠᴀᴛᴇ : *${result.pcEnabled ? 'ᴏɴ' : 'ᴏꜰꜰ'}*
│ ⬡ ɢʀᴏᴜᴘ ɪɴɪ : *${result.groupEnabled === null ? 'ᴊᴀʟᴀɴᴋᴀɴ ᴅɪ ɢʀᴜᴘ' : result.groupEnabled ? 'ᴏɴ' : 'ᴏꜰꜰ'}*
╰─⬣

ᴇʟʏɴɴ ᴀɪ`, ctx.msg)
    }

    const settings = getAutoAiSettings()
    const groupEnabled = groupJid ? Boolean(settings.groups?.[groupJid]) : null
    const configured = hasAutoAiProvider(ctx)
    const btn = new Button(ctx.sock)
    btn
      .setTitle('🤖 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 𝗖𝗢𝗡𝗧𝗥𝗢𝗟')
      .setBody(`ᴀᴜᴛᴏᴀɪ ᴘʀᴏᴠɪᴅᴇʀ: *${configured ? 'ꜱɪᴀᴘ' : 'ʙᴇʟᴜᴍ ᴅɪᴀᴛᴜʀ'}*
ᴘʀɪᴠᴀᴛᴇ: *${settings.pcEnabled ? 'ᴏɴ' : 'ᴏꜰꜰ'}*
ɢʀᴏᴜᴘ ɪɴɪ: *${groupEnabled === null ? 'ʙᴜᴋᴀɴ ɢʀᴜᴘ' : groupEnabled ? 'ᴏɴ' : 'ᴏꜰꜰ'}*

ᴛᴏᴍʙᴏʟ ɪɴɪ ᴍᴇɴɢᴜʙᴀʜ ᴘᴄ ᴅᴀɴ ɢʀᴜᴘ ᴛᴇᴍᴘᴀᴛ ᴄᴏᴍᴍᴀɴᴅ ᴅɪᴊᴀʟᴀɴᴋᴀɴ.`)
      .setFooter(ctx.config.botName)
      .addReply('✅ 𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻', `${ctx.prefix}autoai on`)
      .addReply('❌ 𝗻𝗼𝗻𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻', `${ctx.prefix}autoai off`)
    await btn.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}

export default plugin
