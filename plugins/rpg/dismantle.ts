//---------------------[ PLUGIN: RPG / DISMANTLE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addResource } from '../../database/rpg.js'
const plugin:PluginDef={command:'dismantle',aliases:['bongkar'],description:'𝗺𝗲𝗺𝗯𝗼𝗻𝗴𝗸𝗮𝗿 𝗲𝗾𝘂𝗶𝗽𝗺𝗲𝗻𝘁 𝗮𝗸𝘁𝗶𝗳 𝗺𝗲𝗻𝗷𝗮𝗱𝗶 𝗺𝗮𝘁𝗲𝗿𝗶𝗮𝗹',emoji:'🧰',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),slot=String(ctx.args[0]||'').toLowerCase();if(!['weapon','armor','accessory'].includes(slot))return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}dismantle weapon\`.`,ctx.msg);const gear=u.equipment?.[slot];if(!gear)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ꜱʟᴏᴛ ${slot} ᴋᴏꜱᴏɴɢ.`,ctx.msg);const ore=Math.max(2,Math.floor((Number(gear.atk||0)+Number(gear.def||0))*0.6)),equipment={...(u.equipment||{}),[slot]:null};addResource(jid,'ore',ore);await ctx.updateUser(jid,{equipment,atk:Math.max(1,Number(u.atk||10)-Number(gear.atk||0)),def:Math.max(0,Number(u.def||5)-Number(gear.def||0))});return ctx.reply(ctx.sock,ctx.jid,`> 🧰 *${gear.name||gear.id}* ᴅɪʙᴏɴɢᴋᴀʀ ᴍᴇɴᴊᴀᴅɪ ${ore} ᴏʀᴇ.`,ctx.msg)}}
export default plugin
