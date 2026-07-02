//---------------------[ PLUGIN: RPG / SELL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { removeItem } from '../../database/rpg.js'
const VALUES:any={potion_hp:60,elixir_exp:130,lucky_charm:180,ancient_shard:90,mystic_leaf:55,dragon_scale:220,moonflower:140,sunken_chest:300,ruby_gem:350,sapphire_gem:350,emerald_gem:350}
const plugin:PluginDef={command:'sell',aliases:['jual'],description:'𝗺𝗲𝗻𝗷𝘂𝗮𝗹 𝗶𝘁𝗲𝗺 𝗶𝗻𝘃𝗲𝗻𝘁𝗼𝗿𝘆 𝗸𝗲 𝗡𝗣𝗖',emoji:'💰',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),id=String(ctx.args[0]||'').toLowerCase(),qty=Math.max(1,Math.floor(Number(ctx.args[1]||1)));if(!id)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}sell potion_hp 2\`.`,ctx.msg);const inv=(u.inventory||[]).find((x:any)=>x.id===id),price=VALUES[id]??25;if(!inv||Number(inv.qty||0)<qty)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ɪᴛᴇᴍ ${id} ᴛɪᴅᴀᴋ ᴄᴜᴋᴜᴘ.`,ctx.msg);if(!removeItem(jid,id,qty))return ctx.reply(ctx.sock,ctx.jid,'> ⬣ ᴘᴇɴᴊᴜᴀʟᴀɴ ɢᴀɢᴀʟ.',ctx.msg);const earned=price*qty;await ctx.addGold(jid,earned);return ctx.reply(ctx.sock,ctx.jid,`> 💰 ᴍᴇɴᴊᴜᴀʟ *${id} ×${qty}* ꜱᴇʜᴀʀɢᴀ *${earned} ɢᴏʟᴅ*.`,ctx.msg)}}
export default plugin
