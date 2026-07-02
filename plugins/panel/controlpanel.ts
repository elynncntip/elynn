//---------------------[ PLUGIN: PANEL / CONTROLPANEL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const BANNER_URL = 'https://files.catbox.moe/f1y29f.png'

const plugin: PluginDef = {
  command: 'controlpanel',
  aliases: ['cpanel'],
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, prefix } = ctx

    const btn = new Button(sock)
    btn.setTitle('乂 𝗖𝗢𝗡𝗧𝗥𝗢𝗟 𝗣𝗔𝗡𝗘𝗟 𝗦𝗬𝗦𝗧𝗘𝗠')
    btn.setBody('ꜱɪʟᴀᴋᴀɴ ᴘɪʟɪʜ ᴀᴋꜱɪ ᴍᴀɴᴀᴊᴇᴍᴇɴ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ. ᴋʜᴜꜱᴜꜱ ᴏᴡɴᴇʀ ᴅᴀɴ ᴀᴅᴍɪɴɪꜱᴛʀᴀᴛᴏʀ.')
    btn.setFooter('✦ ᴇʟʏɴɴ ᴀᴅᴍɪɴɪꜱᴛʀᴀᴛɪᴏɴ')

    btn.setParams({
      bottom_sheet: {
        in_thread_buttons_limit: 4,
        divider_indices: [2, 5, 8, 999],
        list_title: '乂 𝗣𝗜𝗟𝗜𝗛𝗔𝗡 𝗔𝗞𝗦𝗜 𝗣𝗔𝗡𝗘𝗟',
        button_title: '乂 𝗟𝗜𝗛𝗔𝗧 𝗠𝗘𝗡𝗨'
      },
      tap_target_configuration: {
        title: '乂 𝗖𝗢𝗡𝗧𝗥𝗢𝗟 𝗣𝗔𝗡𝗘𝗟',
        description: '𝗲𝗹𝘆𝗻𝗻-𝗽𝗿𝗶𝘃𝗮𝘁𝗲-𝗯𝗼𝘁',
        canonical_url: 'https://elynn.xyz',
        domain: 'elynn.xyz',
        thumbnail_url: BANNER_URL,
        button_index: 0
      }
    })

    btn.addSelection('🗂️ 𝗔𝗞𝗦𝗜 𝗦𝗘𝗥𝗩𝗘𝗥 𝗗𝗔𝗡 𝗨𝗦𝗘𝗥')

    btn.makeSection('𝗠𝗔𝗡𝗔𝗚𝗘𝗠𝗘𝗡𝗧 𝗦𝗘𝗥𝗩𝗘𝗥')
    btn.makeRow('⚠️ 𝘀𝘂𝘀𝗽𝗲𝗻𝗱 𝘀𝗲𝗿𝘃𝗲𝗿',    '𝗦𝘂𝘀𝗽𝗲𝗻𝗱',    '𝗕𝗲𝗸𝘂𝗸𝗮𝗻 𝘀𝗲𝗿𝘃𝗲𝗿 — 𝗯𝗼𝘁 𝗮𝗸𝗮𝗻 𝘁𝗮𝗻𝘆𝗮 𝗜𝗗', `${prefix}panelsuspend`)
    btn.makeRow('✅ 𝘂𝗻𝘀𝘂𝘀𝗽𝗲𝗻𝗱 𝘀𝗲𝗿𝘃𝗲𝗿',  '𝗨𝗻𝘀𝘂𝘀𝗽𝗲𝗻𝗱',  '𝗔𝗸𝘁𝗶𝗳𝗸𝗮𝗻 𝗸𝗲𝗺𝗯𝗮𝗹𝗶 𝘀𝗲𝗿𝘃𝗲𝗿 𝘀𝘂𝘀𝗽𝗲𝗻𝗱𝗲𝗱',  `${prefix}panelunsuspend`)
    btn.makeRow('🗑️ 𝗵𝗮𝗽𝘂𝘀 𝘀𝗲𝗿𝘃𝗲𝗿',      '𝗗𝗲𝗹 𝗦𝗲𝗿𝘃𝗲𝗿', '𝗛𝗮𝗽𝘂𝘀 𝘀𝗲𝗿𝘃𝗲𝗿 𝘀𝗲𝗰𝗮𝗿𝗮 𝗽𝗲𝗿𝗺𝗮𝗻𝗲𝗻',       `${prefix}delpanel`)

    btn.makeSection('𝗠𝗔𝗡𝗔𝗚𝗘𝗠𝗘𝗡𝗧 𝗨𝗦𝗘𝗥')
    btn.makeRow('🗑️ 𝗵𝗮𝗽𝘂𝘀 𝘂𝘀𝗲𝗿',        '𝗗𝗲𝗹 𝗨𝘀𝗲𝗿',   '𝗛𝗮𝗽𝘂𝘀 𝘂𝘀𝗲𝗿 + 𝘀𝗲𝗺𝘂𝗮 𝘀𝗲𝗿𝘃𝗲𝗿𝗻𝘆𝗮',       `${prefix}deluser`)
    btn.makeRow('👑 𝗰𝗿𝗲𝗮𝘁𝗲 𝗮𝗱𝗺𝗶𝗻',      '𝗔𝗱𝗺 𝗕𝗮𝗿𝘂',   '𝗕𝘂𝗮𝘁 𝗮𝗸𝘂𝗻 𝗱𝗲𝗻𝗴𝗮𝗻 𝗮𝗸𝘀𝗲𝘀 𝗿𝗼𝗼𝘁 𝗮𝗱𝗺𝗶𝗻',  `${prefix}cadmin`)
    btn.makeRow('➕ 𝗮𝗱𝗱 𝘀𝗲𝗹𝗹𝗲𝗿',         '𝗔𝗱𝗱 𝗦𝗲𝗹𝗹𝗲𝗿', '𝗧𝗮𝗺𝗯𝗮𝗵 𝗻𝗼𝗺𝗼𝗿 𝘀𝗲𝗯𝗮𝗴𝗮𝗶 𝘀𝗲𝗹𝗹𝗲𝗿 𝗽𝗮𝗻𝗲𝗹',  `${prefix}addseller`)

    btn.makeSection('𝗜𝗡𝗙𝗢𝗥𝗠𝗔𝗦𝗜 𝗗𝗔𝗡 𝗟𝗔𝗜𝗡𝗡𝗬𝗔')
    btn.makeRow('📋 𝗹𝗶𝘀𝘁 𝘀𝗲𝗿𝘃𝗲𝗿',       '𝗟𝗶𝘀𝘁 𝗦𝗲𝗿𝘃𝗲𝗿','𝗟𝗶𝗵𝗮𝘁 𝘀𝗲𝗺𝘂𝗮 𝘀𝗲𝗿𝘃𝗲𝗿 𝗱𝗶 𝗽𝗮𝗻𝗲𝗹',        `${prefix}listpanel`)
    btn.makeRow('📋 𝗹𝗶𝘀𝘁 𝘂𝘀𝗲𝗿',         '𝗟𝗶𝘀𝘁 𝗨𝘀𝗲𝗿',  '𝗟𝗶𝗵𝗮𝘁 𝘀𝗲𝗺𝘂𝗮 𝘂𝘀𝗲𝗿 𝘁𝗲𝗿𝗱𝗮𝗳𝘁𝗮𝗿',          `${prefix}listuser`)
    btn.makeRow('➕ 𝗮𝗱𝗱 𝗽𝗮𝗻𝗲𝗹',          '𝗔𝗱𝗱 𝗣𝗮𝗻𝗲𝗹',  '𝗧𝗮𝗺𝗯𝗮𝗵 𝘀𝗲𝗿𝘃𝗲𝗿 𝗸𝗲 𝘂𝘀𝗲𝗿 𝗲𝘅𝗶𝘀𝘁𝗶𝗻𝗴',      `${prefix}addpanel`)

    await btn.send(jid, { quoted: msg })
  }
}

export default plugin
