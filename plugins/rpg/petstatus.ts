//---------------------[ PLUGIN: RPG / PETSTATUS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
const plugin:PluginDef={command:'petstatus',aliases:['statuspet'],description:'𝘀𝘁𝗮𝘁𝘂𝘀 𝗹𝗲𝗻𝗴𝗸𝗮𝗽 𝗽𝗲𝘁 𝗮𝗸𝘁𝗶𝗳',emoji:'📋',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),p=(u.pets||[]).find((x:any)=>x.id===(ctx.args[0]||u.activePet));if(!p)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴘᴇᴛ ᴀᴋᴛɪꜰ. ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}petlist\`.`,ctx.msg);return ctx.reply(ctx.sock,ctx.jid,`*🐾 ᴘᴇᴛ ꜱᴛᴀᴛᴜꜱ*\n${p.name} · ${p.rarity}${p.evolved?' · ᴇᴠᴏʟᴠᴇᴅ':''}\nʟᴠ.${p.level||1} · ᴇxᴘ ${p.exp||0}/${(p.level||1)*30}\nᴘᴏᴡᴇʀ ${p.power||0} · ʜᴜɴɢᴇʀ ${p.hunger??100}%\nɪᴅ: \`${p.id}\``,ctx.msg)}}
export default plugin
