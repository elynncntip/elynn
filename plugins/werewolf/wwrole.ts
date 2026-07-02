//---------------------[ PLUGIN: WEREWOLF / WWROLE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getWerewolfRole } from '../../database/werewolf.js'
const labels:any={werewolf:'WEREWOLF 🐺',seer:'PENERAWANG 🔮',guardian:'PELINDUNG 🛡️',villager:'WARGA DESA 👤'}
const plugin:PluginDef={command:'wwrole',aliases:['roleww'],description:'𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗿𝗼𝗹𝗲 𝗪𝗲𝗿𝗲𝘄𝗼𝗹𝗳 𝘀𝗲𝗰𝗮𝗿𝗮 𝗿𝗮𝗵𝗮𝘀𝗶𝗮',emoji:'🎭',category:'game',isPrivate:true,
async run(ctx:PluginCtx){const data=getWerewolfRole(await ctx.normalizeLid(ctx.sender));if(!data)return ctx.reply(ctx.sock,ctx.jid,'> ⬣ ᴋᴀᴍᴜ ᴛɪᴅᴀᴋ ꜱᴇᴅᴀɴɢ ʙᴇʀᴍᴀɪɴ ᴡᴇʀᴇᴡᴏʟꜰ.',ctx.msg);await ctx.reply(ctx.sock,ctx.jid,`乂 *ʀᴏʟᴇ ᴋᴀᴍᴜ*\n\n⬡ ʀᴏʟᴇ: *${labels[data.player.role]||data.player.role||'ʙᴇʟᴜᴍ ᴅɪʙᴀɢɪ'}*\n⬡ ɴᴏᴍᴏʀ ᴘᴇᴍᴀɪɴ: *${data.number}*\n⬡ ꜱᴛᴀᴛᴜꜱ: *${data.player.isAlive?'ʜɪᴅᴜᴘ':'ᴍᴀᴛɪ'}*\n⬡ ꜰᴀꜱᴇ: *${String(data.session.phase).toUpperCase()}*\n\nᴇʟʏɴɴ ᴀɪ`,ctx.msg)}}
export default plugin
