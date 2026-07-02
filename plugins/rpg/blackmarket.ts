//---------------------[ PLUGIN: RPG / BLACKMARKET ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { addItem } from '../../database/rpg.js'
import { rpgMedia } from '../../settings/settings-rpg.js'
const STOCK:any={mystery_box:{name:'Mystery Box',price:650},ruby_gem:{name:'Ruby Gem',price:900},forbidden_scroll:{name:'Forbidden Scroll',price:1400}}
const plugin:PluginDef={command:'blackmarket',aliases:['pasarhitam'],description:'𝗽𝗮𝘀𝗮𝗿 𝗶𝘁𝗲𝗺 𝗹𝗮𝗻𝗴𝗸𝗮 𝗱𝗲𝗻𝗴𝗮𝗻 𝗿𝗶𝘀𝗶𝗸𝗼 𝗽𝗲𝗻𝗶𝗽𝘂𝗮𝗻',emoji:'🕶️',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),id=String(ctx.args[0]||'').toLowerCase(),x=STOCK[id];if(x){if((u.gold||0)<x.price)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ʙᴜᴛᴜʜ ${x.price} ɢᴏʟᴅ.`,ctx.msg);await ctx.addGold(jid,-x.price);const success=Math.random()>.18;if(success){addItem(jid,id,1);return ctx.reply(ctx.sock,ctx.jid,`> 🕶️ ᴛʀᴀɴꜱᴀᴋꜱɪ ꜱᴇʟᴇꜱᴀɪ: *${x.name}*.`,ctx.msg)}return ctx.reply(ctx.sock,ctx.jid,`> ⚠️ ᴘᴇᴅᴀɢᴀɴɢ ᴋᴀʙᴜʀ. ᴋᴀᴍᴜ ᴋᴇʜɪʟᴀɴɢᴀɴ ${x.price} ɢᴏʟᴅ.`,ctx.msg)}const btn=new ButtonV2(ctx.sock);btn.setTitle('🕶️ 𝗕𝗟𝗔𝗖𝗞 𝗠𝗔𝗥𝗞𝗘𝗧').setSubtitle('𝟭𝟴% 𝗿𝗶𝘀𝗶𝗸𝗼 𝗱𝗶𝘁𝗶𝗽𝘂').setBody(`ꜱᴀʟᴅᴏ: ${u.gold||0} ɢᴏʟᴅ\nᴛʀᴀɴꜱᴀᴋꜱɪ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪʙᴀᴛᴀʟᴋᴀɴ.`).setFooter(ctx.config.botName).setThumbnail(rpgMedia.blackMarketThumbnail);for(const [key,v] of Object.entries(STOCK) as any)btn.addButton(`${v.name} · ${v.price}`,`${ctx.prefix}blackmarket ${key}`);await btn.send(ctx.jid,{quoted:ctx.msg})}}
export default plugin
