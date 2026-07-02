//---------------------[ PLUGIN: RPG / MONTHLY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addItem } from '../../database/rpg.js'
const plugin:PluginDef={command:'monthly',aliases:['monthlyreward'],description:'𝗸𝗹𝗮𝗶𝗺 𝗵𝗮𝗱𝗶𝗮𝗵 𝗯𝘂𝗹𝗮𝗻𝗮𝗻 𝗥𝗣𝗚',emoji:'🗓️',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),now=Date.now(),cd=30*24*3600_000,rem=cd-(now-(u.lastMonthly||0));if(rem>0)return ctx.reply(ctx.sock,ctx.jid,`> ⏳ ᴍᴏɴᴛʜʟʏ ᴛᴇʀꜱᴇᴅɪᴀ ᴅᴀʟᴀᴍ ${Math.ceil(rem/86400000)} ʜᴀʀɪ.`,ctx.msg);const gold=4500+Number(u.level||1)*180,exp=600+Number(u.level||1)*30;await ctx.addGold(jid,gold);await ctx.addExp(jid,exp);addItem(jid,'royal_monthly_chest',1);await ctx.updateUser(jid,{lastMonthly:now});return ctx.reply(ctx.sock,ctx.jid,`> 🗓️ ᴍᴏɴᴛʜʟʏ ᴅɪᴋʟᴀɪᴍ: *+${gold} ɢᴏʟᴅ · +${exp} ᴇxᴘ · ʀᴏʏᴀʟ ᴄʜᴇꜱᴛ ×1*.`,ctx.msg)}}
export default plugin
