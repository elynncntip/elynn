//---------------------[ PLUGIN: RPG / HERBALISM ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addResource, addItem } from '../../database/rpg.js'
const plugin:PluginDef={command:'herbalism',aliases:['herb'],description:'𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝘁𝗮𝗻𝗮𝗺𝗮𝗻 𝗼𝗯𝗮𝘁 𝘂𝗻𝘁𝘂𝗸 𝗮𝗹𝗰𝗵𝗲𝗺𝘆',emoji:'🌿',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),now=Date.now(),cd=4*60_000,rem=cd-(now-(u.lastHerbalism||0));if(rem>0)return ctx.reply(ctx.sock,ctx.jid,`> ⏳ ᴛᴀɴᴀᴍᴀɴ ᴏʙᴀᴛ ᴛᴜᴍʙᴜʜ ʟᴀɢɪ ᴅᴀʟᴀᴍ ${Math.ceil(rem/1000)} ᴅᴇᴛɪᴋ.`,ctx.msg);const prof=Number(u.professions?.herbalism||1),qty=2+Math.floor(Math.random()*4)+Math.floor(prof/8),total=addResource(jid,'herbs',qty),rare=Math.random()<.08;if(rare)addItem(jid,'moonflower',1);await ctx.addExp(jid,10+qty);await ctx.updateUser(jid,{lastHerbalism:now,professions:{...(u.professions||{}),herbalism:prof+1}});return ctx.reply(ctx.sock,ctx.jid,`> 🌿 ʜᴇʀʙᴀʟɪꜱᴍ ʙᴇʀʜᴀꜱɪʟ: *ʜᴇʀʙꜱ +${qty}*${rare?' · ᴍᴏᴏɴꜰʟᴏᴡᴇʀ +1':''}\n> ᴛᴏᴛᴀʟ ${total} · ʟᴠ.${prof+1}`,ctx.msg)}}
export default plugin
