//---------------------[ PLUGIN: AUTOAI / CLEARAIHISTORY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { clearAutoAiHistory, historyKey } from '../../database/autoai.js'
const plugin:PluginDef={command:'clearaihistory',aliases:['resetaichat'],description:'𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝗿𝗶𝘄𝗮𝘆𝗮𝘁 𝗘𝗹𝘆𝗻𝗻 𝗔𝗜 𝗽𝗮𝗱𝗮 𝗰𝗵𝗮𝘁 𝗶𝗻𝗶',emoji:'🧹',category:'ai',isAdmin:true,
async run(ctx:PluginCtx){clearAutoAiHistory(historyKey(ctx.jid,ctx.isGroup(ctx.jid)));await ctx.reply(ctx.sock,ctx.jid,'> 🧹 ʀɪᴡᴀʏᴀᴛ ᴇʟʏɴɴ ᴀɪ ᴘᴀᴅᴀ ᴄʜᴀᴛ ɪɴɪ ꜱᴜᴅᴀʜ ᴅɪʙᴇʀꜱɪʜᴋᴀɴ.',ctx.msg)}}
export default plugin
