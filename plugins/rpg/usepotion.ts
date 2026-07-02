//---------------------[ PLUGIN: RPG / USEPOTION ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { removeItem } from '../../database/rpg.js'
const plugin:PluginDef={command:'usepotion',aliases:['potion'],description:'𝗺𝗲𝗻𝗴𝗴𝘂𝗻𝗮𝗸𝗮𝗻 𝗽𝗼𝘁𝗶𝗼𝗻 𝗱𝗮𝗿𝗶 𝗶𝗻𝘃𝗲𝗻𝘁𝗼𝗿𝘆',emoji:'🧪',category:'rpg',requiresRpgEnabled:true,
async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender);const user=await ctx.getUser(jid);const type=String(ctx.args[0]||'normal').toLowerCase();const id=['mega','potion_mega'].includes(type)?'potion_mega':'potion_hp';const amount=id==='potion_mega'?9999:50;if(!removeItem(jid,id,1))return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ᴋᴀᴍᴜ ᴛɪᴅᴀᴋ ᴘᴜɴʏᴀ \`${id}\`. ʙᴇʟɪ ʟᴇᴡᴀᴛ \`${ctx.prefix}buy ${id}\`.`,ctx.msg);const before=Number(user.hp||0),after=Math.min(Number(user.maxHp||100),before+amount);await ctx.updateUser(jid,{hp:after});await ctx.reply(ctx.sock,ctx.jid,`*🧪 ᴘᴏᴛɪᴏɴ ᴅɪɢᴜɴᴀᴋᴀɴ*\nʜᴘ: *${before} → ${after}/${user.maxHp||100}*\n> ${id==='potion_mega'?'ᴍᴇɢᴀ ᴘᴏᴛɪᴏɴ':'ʜᴇᴀʟɪɴɢ ᴘᴏᴛɪᴏɴ'} ʙᴇʀᴋᴜʀᴀɴɢ 1.`,ctx.msg)}}
export default plugin
