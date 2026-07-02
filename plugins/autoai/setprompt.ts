//---------------------[ PLUGIN: AUTOAI / SETPROMPT ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { setAutoAiPrompt } from '../../database/autoai.js'
const plugin:PluginDef={command:'setprompt',aliases:['setaiprompt'],description:'𝗺𝗲𝗻𝗴𝗮𝘁𝘂𝗿 𝘀𝘆𝘀𝘁𝗲𝗺 𝗽𝗿𝗼𝗺𝗽𝘁 𝗘𝗹𝘆𝗻𝗻 𝗔𝗜 𝗞𝗶𝗺𝗶',emoji:'🧠',category:'ai',isOwner:true,
async run(ctx:PluginCtx){if(!ctx.text?.trim())return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}setprompt <persona/instruksi>\`.`,ctx.msg);const prompt=setAutoAiPrompt(ctx.text);await ctx.reply(ctx.sock,ctx.jid,`> ✅ ꜱʏꜱᴛᴇᴍ ᴘʀᴏᴍᴘᴛ ᴇʟʏɴɴ ᴀɪ ᴅɪᴘᴇʀʙᴀʀᴜɪ (${prompt.length} ᴋᴀʀᴀᴋᴛᴇʀ).`,ctx.msg)}}
export default plugin
