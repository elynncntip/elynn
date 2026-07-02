//---------------------[ PLUGIN: RPG / FARMING ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
const plugin:PluginDef={command:'farming',aliases:['farm'],description:'𝗱𝗮𝘀𝗵𝗯𝗼𝗮𝗿𝗱 𝗹𝗮𝗵𝗮𝗻, 𝘁𝗮𝗻𝗮𝗺𝗮𝗻, 𝗱𝗮𝗻 𝗽𝗮𝗻𝗲𝗻',emoji:'🚜',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),farm={plots:3,planted:[],harvests:0,...(u.farm||{})},ready=farm.planted.filter((p:any)=>Number(p.readyAt)<=Date.now()).length;const btn=new Button(ctx.sock);btn.setTitle('🚜 𝗙𝗔𝗥𝗠').setBody(`ᴘʟᴏᴛ: *${farm.planted.length}/${farm.plots}* · ꜱɪᴀᴘ ᴘᴀɴᴇɴ: *${ready}*\nᴛᴏᴛᴀʟ ᴘᴀɴᴇɴ: *${farm.harvests}* · ᴄʀᴏᴘꜱ: *${u.resources?.crops||0}*`).setFooter(ctx.config.botName).addReply('🌱 𝗧𝗮𝗻𝗮𝗺',`${ctx.prefix}planting`).addReply('🌾 𝗣𝗮𝗻𝗲𝗻',`${ctx.prefix}harvest`).addReply('🎒 𝗜𝗻𝘃𝗲𝗻𝘁𝗼𝗿𝘆',`${ctx.prefix}inventory`);await btn.send(ctx.jid,{quoted:ctx.msg})}}
export default plugin
