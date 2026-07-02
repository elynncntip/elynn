//---------------------[ PLUGIN: RPG / WEEKLY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addItem } from '../../database/rpg.js'
const plugin:PluginDef={command:'weekly',aliases:['weeklyreward'],description:'𝗸𝗹𝗮𝗶𝗺 𝗵𝗮𝗱𝗶𝗮𝗵 𝗺𝗶𝗻𝗴𝗴𝘂𝗮𝗻 𝗥𝗣𝗚',emoji:'📅',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),now=Date.now(),cd=7*24*3600_000,rem=cd-(now-(u.lastWeekly||0));if(rem>0)return ctx.reply(ctx.sock,ctx.jid,`> ⏳ ᴡᴇᴇᴋʟʏ ᴛᴇʀꜱᴇᴅɪᴀ ᴅᴀʟᴀᴍ ${Math.ceil(rem/86400000)} ʜᴀʀɪ.`,ctx.msg);const gold=1200+Number(u.level||1)*80,exp=180+Number(u.level||1)*15;await ctx.addGold(jid,gold);await ctx.addExp(jid,exp);addItem(jid,'weekly_chest',1);await ctx.updateUser(jid,{lastWeekly:now});return ctx.reply(ctx.sock,ctx.jid,`> 📅 ᴡᴇᴇᴋʟʏ ᴅɪᴋʟᴀɪᴍ: *+${gold} ɢᴏʟᴅ · +${exp} ᴇxᴘ · ᴡᴇᴇᴋʟʏ ᴄʜᴇꜱᴛ ×1*.`,ctx.msg)}}
export default plugin
