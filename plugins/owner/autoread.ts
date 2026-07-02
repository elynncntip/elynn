//---------------------[ PLUGIN: OWNER / AUTOREAD ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { isAutoreadEnabled, setAutoreadEnabled } from '../../database/systemSettings.js'

const plugin: PluginDef = {
  command: 'autoread',
  aliases: ['readmode'],
  description: '𝗺𝗲𝗻𝗴𝗮𝘁𝘂𝗿 𝘁𝗮𝗻𝗱𝗮 𝗯𝗮𝗰𝗮 𝗼𝘁𝗼𝗺𝗮𝘁𝗶𝘀 𝘂𝗻𝘁𝘂𝗸 𝗽𝗲𝘀𝗮𝗻 𝗺𝗮𝘀𝘂𝗸',
  emoji: '👁️',
  category: 'owner',
  isOwner: true,
  ignoreFeatureBan: true,

  async run(ctx: PluginCtx) {
    const action = String(ctx.args[0] || '').trim().toLowerCase()

    if (action === 'on' || action === 'off') {
      const enabled = setAutoreadEnabled(action === 'on')
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `ᴀᴜᴛᴏʀᴇᴀᴅ ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
    }

    const enabled = isAutoreadEnabled()
    const btn = new ButtonV2(ctx.sock)

    btn.setMedia({ headerType: 1 })
    btn.setTitle('𝗲𝗹𝘆𝗻𝗻 𝗮𝗶')
    btn.setSubtitle('𝗮𝘂𝘁𝗼𝗿𝗲𝗮𝗱 𝘀𝘆𝘀𝘁𝗲𝗺')
    btn.setBody(`👁️ ᴀᴜᴛᴏʀᴇᴀᴅ\nꜱᴛᴀᴛᴜꜱ: *${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}*`)
    btn.setFooter(
      enabled
        ? 'ꜱᴇᴛɪᴀᴘ ᴘᴇꜱᴀɴ ᴍᴀꜱᴜᴋ ᴀᴋᴀɴ ʟᴀɴɢꜱᴜɴɢ ᴅɪʙᴇʀɪ ᴛᴀɴᴅᴀ ꜱᴜᴅᴀʜ ᴅɪʙᴀᴄᴀ. ᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇᴍᴀᴛɪᴋᴀɴɴʏᴀ.'
        : 'ᴘᴇꜱᴀɴ ᴍᴀꜱᴜᴋ ᴛɪᴅᴀᴋ ᴀᴋᴀɴ ᴅɪʙᴇʀɪ ᴛᴀɴᴅᴀ ꜱᴜᴅᴀʜ ᴅɪʙᴀᴄᴀ ꜱᴇᴄᴀʀᴀ ᴏᴛᴏᴍᴀᴛɪꜱ. ᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴɢᴀᴋᴛɪꜰᴋᴀɴɴʏᴀ.'
    )
    btn.addPayload({
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2
      }
    })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}autoread ${enabled ? 'off' : 'on'}`
    )

    await btn.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}

export default plugin
