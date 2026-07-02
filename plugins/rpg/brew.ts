//---------------------[ PLUGIN: RPG / BREW ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { removeItem, addItem } from '../../database/rpg.js'
const plugin:PluginDef={command:'brew',aliases:['seduh'],description:'𝗺𝗲𝗻𝗶𝗻𝗴𝗸𝗮𝘁𝗸𝗮𝗻 𝗽𝗼𝘁𝗶𝗼𝗻 𝗺𝗲𝗻𝗷𝗮𝗱𝗶 𝘃𝗲𝗿𝘀𝗶 𝗸𝘂𝗮𝘁',emoji:'🧪',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),id=String(ctx.args[0]||'potion_hp').toLowerCase(),map:any={potion_hp:'greater_potion_hp',elixir_exp:'greater_elixir_exp'};if(!map[id])return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ʙᴀʜᴀɴ: ᴘᴏᴛɪᴏɴ_ʜᴘ ᴀᴛᴀᴜ ᴇʟɪxɪʀ_ᴇxᴘ.`,ctx.msg);if(!removeItem(jid,id,2))return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ʙᴜᴛᴜʜ 2 × ${id}.`,ctx.msg);addItem(jid,map[id],1);await ctx.addExp(jid,15);return ctx.reply(ctx.sock,ctx.jid,`> 🧪 2 × ${id} ᴅɪꜱᴇᴅᴜʜ ᴍᴇɴᴊᴀᴅɪ *${map[id]}*.`,ctx.msg)}}
export default plugin
