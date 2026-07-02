//---------------------[ PLUGIN: MAIN / HELP ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'help',
  aliases: ['tutorial'],
  description: '𝗽𝗮𝗻𝗱𝘂𝗮𝗻 𝗽𝗲𝗺𝘂𝗹𝗮 𝗺𝗲𝗻𝗴𝗴𝘂𝗻𝗮𝗸𝗮𝗻 𝗯𝗼𝘁',
  emoji: '❓',
  category: 'main',
  ignoreFeatureBan: true,
  async run(ctx: PluginCtx) {
    const page = String(ctx.args[0] || 'basic').toLowerCase()
    const pages: Record<string, { title: string, body: string }> = {
      basic: {
        title: '❓ 𝗛𝗘𝗟𝗣 — 𝗗𝗔𝗦𝗔𝗥',
        body: `1. ᴀᴡᴀʟɪ ᴘᴇʀɪɴᴛᴀʜ ᴅᴇɴɢᴀɴ ᴘʀᴇꜰɪx \`${ctx.prefix}\`.\n2. ꜰᴏʀᴍᴀᴛ ᴜᴍᴜᴍ: \`${ctx.prefix}command argumen\`.\n3. ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}profile\`, \`${ctx.prefix}suit @orang\`.\n4. ᴊɪᴋᴀ ᴀᴅᴀ ᴛᴏᴍʙᴏʟ, ᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟɴʏᴀ—ᴊᴀɴɢᴀɴ ꜱᴀʟɪɴ ʟᴀʙᴇʟɴʏᴀ.\n5. ᴋᴇᴛɪᴋ \`${ctx.prefix}allmenu\` ᴜɴᴛᴜᴋ ᴅᴀꜰᴛᴀʀ ꜰɪᴛᴜʀ.\n> ᴘʀᴇꜰɪx ᴀᴅᴀʟᴀʜ ᴛᴀɴᴅᴀ ꜱᴇʙᴇʟᴜᴍ ᴄᴏᴍᴍᴀɴᴅ.`
      },
      group: {
        title: '👥 𝗛𝗘𝗟𝗣 — 𝗚𝗥𝗨𝗣',
        body: `• ᴛᴀɢ ᴜꜱᴇʀ: \`${ctx.prefix}suit @member\`.\n• ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ᴊɪᴋᴀ ᴄᴏᴍᴍᴀɴᴅ ᴍᴇᴍɪɴᴛᴀ ᴛᴀʀɢᴇᴛ.\n• ꜰɪᴛᴜʀ ᴀᴅᴍɪɴ ʜᴀɴʏᴀ ʙᴇʀᴊᴀʟᴀɴ ᴊɪᴋᴀ ʙᴏᴛ ᴊᴜɢᴀ ᴀᴅᴍɪɴ.\n• ᴊᴀɴɢᴀɴ ᴋɪʀɪᴍ ᴊɪᴅ ᴍᴇɴᴛᴀʜ ᴋᴇᴄᴜᴀʟɪ ᴅɪᴍɪɴᴛᴀ.\n> ᴊɪᴅ ᴀᴅᴀʟᴀʜ ᴀʟᴀᴍᴀᴛ ɪɴᴛᴇʀɴᴀʟ ᴡʜᴀᴛꜱᴀᴘᴘ, ᴍɪꜱᴀʟɴʏᴀ ɴᴏᴍᴏʀ@ꜱᴇʀᴠᴇʀ.`
      },
      rpg: {
        title: '⚔️ 𝗛𝗘𝗟𝗣 — 𝗥𝗣𝗚',
        body: `• ᴍᴜʟᴀɪ ᴅᴀʀɪ \`${ctx.prefix}profile\` ᴅᴀɴ \`${ctx.prefix}daily\`.\n• ɴᴀɪᴋᴋᴀɴ ʟᴇᴠᴇʟ ʟᴇᴡᴀᴛ ʜᴜɴᴛ, ᴀᴅᴠᴇɴᴛᴜʀᴇ, ǫᴜᴇꜱᴛ, ᴅᴀɴ ᴅᴜɴɢᴇᴏɴ.\n• ʜᴘ ʜᴀʙɪꜱ? ᴘᴀᴋᴀɪ \`${ctx.prefix}heal\` ᴀᴛᴀᴜ ᴘᴏᴛɪᴏɴ.\n• ᴄᴏᴏʟᴅᴏᴡɴ = ᴡᴀᴋᴛᴜ ᴛᴜɴɢɢᴜ ꜱᴇʙᴇʟᴜᴍ ᴀᴋꜱɪ ᴅᴀᴘᴀᴛ ᴅɪᴜʟᴀɴɢ.\n> ʟɪʜᴀᴛ ꜱᴇᴍᴜᴀ ᴀᴋꜱɪ ᴅɪ \`${ctx.prefix}rpgmenu\`.`
      },
      problem: {
        title: '🛠️ 𝗛𝗘𝗟𝗣 — 𝗠𝗔𝗦𝗔𝗟𝗔𝗛',
        body: `• ᴄᴏᴍᴍᴀɴᴅ ᴅɪᴀᴍ: ᴄᴇᴋ ᴘʀᴇꜰɪx ᴅᴀɴ ᴇᴊᴀᴀɴ.\n• ᴛᴏᴍʙᴏʟ ʟᴀᴍᴀ ʙɪꜱᴀ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ; ᴊᴀʟᴀɴᴋᴀɴ ᴄᴏᴍᴍᴀɴᴅ ʙᴀʀᴜ.\n• ꜰɪᴛᴜʀ ɢʀᴜᴘ ɢᴀɢᴀʟ: ᴘᴀꜱᴛɪᴋᴀɴ ʙᴏᴛ ᴀᴅᴍɪɴ.\n• ᴋɪʀɪᴍ ꜱᴄʀᴇᴇɴꜱʜᴏᴛ + ɴᴀᴍᴀ ᴄᴏᴍᴍᴀɴᴅ ᴋᴇ ᴏᴡɴᴇʀ.\n> ᴊᴀɴɢᴀɴ ᴋɪʀɪᴍ ꜱᴇꜱꜱɪᴏɴ, ᴛᴏᴋᴇɴ, ᴀᴛᴀᴜ ᴀᴘɪ ᴋᴇʏ ᴋᴇ ᴏʀᴀɴɢ ʟᴀɪɴ.`
      }
    }
    const selected = pages[page] || pages.basic
    const btn = new Button(ctx.sock)
    btn.setTitle(selected.title).setBody(selected.body).setFooter(ctx.config.botName)
      .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗵𝗮𝗹𝗮𝗺𝗮𝗻 𝗯𝗮𝗻𝘁𝘂𝗮𝗻').makeSection('𝗧𝗨𝗧𝗢𝗥𝗜𝗔𝗟 𝗕𝗢𝗧', '𝗣𝗘𝗠𝗨𝗟𝗔')
    btn.makeRow('', '📘 𝗗𝗮𝘀𝗮𝗿', '𝗣𝗿𝗲𝗳𝗶𝘅 𝗱𝗮𝗻 𝗳𝗼𝗿𝗺𝗮𝘁 𝗰𝗼𝗺𝗺𝗮𝗻𝗱', `${ctx.prefix}help basic`)
    btn.makeRow('', '👥 𝗚𝗿𝘂𝗽', '𝗧𝗮𝗴, 𝗿𝗲𝗽𝗹𝘆, 𝗱𝗮𝗻 𝗵𝗮𝗸 𝗮𝗱𝗺𝗶𝗻', `${ctx.prefix}help group`)
    btn.makeRow('', '⚔️ 𝗥𝗣𝗚', '𝗟𝗲𝘃𝗲𝗹, 𝗛𝗣, 𝗱𝗮𝗻 𝗰𝗼𝗼𝗹𝗱𝗼𝘄𝗻', `${ctx.prefix}help rpg`)
    btn.makeRow('', '🛠️ 𝗧𝗿𝗼𝘂𝗯𝗹𝗲𝘀𝗵𝗼𝗼𝘁𝗶𝗻𝗴', '𝗦𝗮𝗮𝘁 𝗳𝗶𝘁𝘂𝗿 𝘁𝗶𝗱𝗮𝗸 𝗯𝗲𝗿𝗷𝗮𝗹𝗮𝗻', `${ctx.prefix}help problem`)
    btn.addReply('📜 𝗦𝗲𝗺𝘂𝗮 𝗠𝗲𝗻𝘂', `${ctx.prefix}allmenu`)
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}
export default plugin
