//---------------------[ PLUGIN: RPG / CLAIMRACE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
const RACES:any={human:{name:'Human',atk:2,def:2,hp:10},elf:{name:'Elf',atk:4,def:1,hp:5},orc:{name:'Orc',atk:6,def:0,hp:15},dwarf:{name:'Dwarf',atk:1,def:5,hp:20}}
const plugin:PluginDef={command:'claimrace',aliases:['race'],description:'𝗺𝗲𝗺𝗶𝗹𝗶𝗵 𝗿𝗮𝗰𝗲 𝗽𝗲𝗿𝗺𝗮𝗻𝗲𝗻 𝗸𝗮𝗿𝗮𝗸𝘁𝗲𝗿',emoji:'🧬',category:'rpg',requiresRpgEnabled:true,
async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender);const user=await ctx.getUser(jid);if(user.raceClaimed)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ʀᴀᴄᴇ ꜱᴜᴅᴀʜ ᴅɪᴋʟᴀɪᴍ: *${user.race}*.`,ctx.msg);const key=String(ctx.args[0]||'').toLowerCase();if(RACES[key]){const r=RACES[key];await ctx.updateUser(jid,{race:r.name,raceClaimed:true,raceBonuses:{atk:r.atk,def:r.def,hp:r.hp},atk:(user.atk||10)+r.atk,def:(user.def||5)+r.def,maxHp:(user.maxHp||100)+r.hp,hp:(user.hp||100)+r.hp});return ctx.reply(ctx.sock,ctx.jid,`> 🧬 ʀᴀᴄᴇ *${r.name}* ᴅɪᴋʟᴀɪᴍ. ᴘɪʟɪʜᴀɴ ɪɴɪ ᴘᴇʀᴍᴀɴᴇɴ.`,ctx.msg)}const btn=new Button(ctx.sock);btn.setTitle('🧬 𝗣𝗜𝗟𝗜𝗛 𝗥𝗔𝗖𝗘').setBody('ꜱᴇᴛɪᴀᴘ ᴀᴋᴜɴ ʜᴀɴʏᴀ ᴅᴀᴘᴀᴛ ᴍᴇᴍɪʟɪʜ ꜱᴇᴋᴀʟɪ.').setFooter(ctx.config.botName).addSelection('𝗥𝗮𝗰𝗲 𝘁𝗲𝗿𝘀𝗲𝗱𝗶𝗮').makeSection('𝗖𝗛𝗔𝗥𝗔𝗖𝗧𝗘𝗥 𝗥𝗔𝗖𝗘','𝗣𝗘𝗥𝗠𝗔𝗡𝗘𝗡');for(const [id,r] of Object.entries(RACES) as any)btn.makeRow('',r.name,`𝗔𝗧𝗞 +${r.atk} · 𝗗𝗘𝗙 +${r.def} · 𝗛𝗣 +${r.hp}`,`${ctx.prefix}claimrace ${id}`);await btn.send(ctx.jid,{quoted:ctx.msg})}}
export default plugin
