//---------------------[ PLUGIN: RPG / SLAUGHTER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addResource } from '../../database/rpg.js'
const plugin:PluginDef={command:'slaughter',aliases:['butcher'],description:'𝗺𝗲𝗻𝗴𝗼𝗹𝗮𝗵 𝘁𝗲𝗿𝗻𝗮𝗸 𝘃𝗶𝗿𝘁𝘂𝗮𝗹 𝗺𝗲𝗻𝗷𝗮𝗱𝗶 𝗺𝗲𝗮𝘁',emoji:'🥩',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),now=Date.now(),cd=8*60_000,rem=cd-(now-(u.lastSlaughter||0));if(rem>0)return ctx.reply(ctx.sock,ctx.jid,`> ⏳ ᴋᴀɴᴅᴀɴɢ ꜱɪᴀᴘ ʟᴀɢɪ ᴅᴀʟᴀᴍ ${Math.ceil(rem/60000)} ᴍᴇɴɪᴛ.`,ctx.msg);const fee=75;if((u.gold||0)<fee)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ʙɪᴀʏᴀ ᴛᴇʀɴᴀᴋ ${fee} ɢᴏʟᴅ.`,ctx.msg);const qty=4+Math.floor(Math.random()*5),total=addResource(jid,'meat',qty);await ctx.addGold(jid,-fee);await ctx.addExp(jid,12);await ctx.updateUser(jid,{lastSlaughter:now});return ctx.reply(ctx.sock,ctx.jid,`> 🥩 ᴍᴇᴍᴘᴇʀᴏʟᴇʜ *${qty} ᴍᴇᴀᴛ* ᴅᴇɴɢᴀɴ ʙɪᴀʏᴀ ${fee} ɢᴏʟᴅ.\n> ᴛᴏᴛᴀʟ ᴍᴇᴀᴛ: ${total}.`,ctx.msg)}}
export default plugin
