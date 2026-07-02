//---------------------[ PLUGIN: RPG / EXPLORE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addResource } from '../../database/rpg.js'
const plugin:PluginDef={command:'explore',aliases:['jelajah'],description:'𝗺𝗲𝗻𝗷𝗲𝗹𝗮𝗷𝗮𝗵 𝗹𝗼𝗸𝗮𝘀𝗶 𝘂𝗻𝘁𝘂𝗸 𝗿𝗲𝘀𝗼𝘂𝗿𝗰𝗲 𝗱𝗮𝗻 𝗘𝗫𝗣 𝗸𝗲𝗰𝗶𝗹',emoji:'🧭',category:'rpg',requiresRpgEnabled:true,
async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),now=Date.now(),rem=3*60_000-(now-(u.lastExplore||0));if(rem>0)return ctx.reply(ctx.sock,ctx.jid,`> ⏳ ᴊᴇʟᴀᴊᴀʜ ʟᴀɢɪ ᴅᴀʟᴀᴍ ${Math.ceil(rem/1000)} ᴅᴇᴛɪᴋ.`,ctx.msg);const finds=[['ore','⛏️ Ore'],['wood','🪵 Wood'],['herbs','🌿 Herbs'],['fish','🐟 Fish']],find=finds[Math.floor(Math.random()*finds.length)],qty=1+Math.floor(Math.random()*4),exp=8+Math.floor(Math.random()*10);addResource(jid,find[0],qty);await ctx.addExp(jid,exp);await ctx.updateUser(jid,{lastExplore:now});await ctx.reply(ctx.sock,ctx.jid,`*🧭 ᴇxᴘʟᴏʀᴇ — ${u.location||'ᴇʟʏɴɴ ᴛᴏᴡɴ'}*\nᴍᴇɴᴇᴍᴜᴋᴀɴ ${find[1]} ×${qty}\n+${exp} ᴇxᴘ`,ctx.msg)}}
export default plugin
