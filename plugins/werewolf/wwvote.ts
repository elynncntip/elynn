//---------------------[ PLUGIN: WEREWOLF / WWVOTE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { submitWerewolfVote } from '../../database/werewolf.js'
const plugin:PluginDef={command:'wwvote',aliases:[],description:'𝗺𝗲𝗺𝗯𝗲𝗿𝗶𝗸𝗮𝗻 𝘃𝗼𝘁𝗲 𝘀𝗮𝗮𝘁 𝗽𝗲𝗻𝗴𝗵𝗮𝗸𝗶𝗺𝗮𝗻 𝗪𝗲𝗿𝗲𝘄𝗼𝗹𝗳',emoji:'⚖️',category:'game',isGroup:true,
async run(ctx:PluginCtx){if(!ctx.args[0])return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}wwvote <nomor/skip>\`.`,ctx.msg);try{const result=await submitWerewolfVote(ctx.jid,await ctx.normalizeLid(ctx.sender),ctx.args[0]);await ctx.reply(ctx.sock,ctx.jid,`> ⚖️ ᴠᴏᴛᴇ ᴅɪꜱɪᴍᴘᴀɴ. *${result.count}/${result.total}* ᴘᴇᴍᴀɪɴ ʜɪᴅᴜᴘ ꜱᴜᴅᴀʜ ᴍᴇᴍɪʟɪʜ.`,ctx.msg)}catch(error:any){await ctx.reply(ctx.sock,ctx.jid,`> ⬣ ${error.message}`,ctx.msg)}}}
export default plugin
