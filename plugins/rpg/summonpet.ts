//---------------------[ PLUGIN: RPG / SUMMONPET ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
const plugin:PluginDef={command:'summonpet',aliases:['petactive'],description:'𝗺𝗲𝗻𝗲𝘁𝗮𝗽𝗸𝗮𝗻 𝗽𝗲𝘁 𝗮𝗸𝘁𝗶𝗳',emoji:'✨',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),id=String(ctx.args[0]||'');const pet=(u.pets||[]).find((p:any)=>p.id===id);if(!pet)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ᴘɪʟɪʜ ɪᴅ ᴅᴀʀɪ \`${ctx.prefix}petlist\`.`,ctx.msg);await ctx.updateUser(jid,{activePet:id});return ctx.reply(ctx.sock,ctx.jid,`> ✨ *${pet.name}* ꜱᴇᴋᴀʀᴀɴɢ ᴍᴇɴᴊᴀᴅɪ ᴘᴇᴛ ᴀᴋᴛɪꜰ.`,ctx.msg)}}
export default plugin
