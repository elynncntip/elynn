//---------------------[ PLUGIN: RPG / BLACKSMITH ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { rpgMedia } from '../../settings/settings-rpg.js'
const plugin:PluginDef={command:'blacksmith',aliases:['smith'],description:'𝗺𝗲𝗹𝗮𝘁𝗶𝗵 𝗽𝗿𝗼𝗳𝗲𝘀𝗶 𝗯𝗹𝗮𝗰𝗸𝘀𝗺𝗶𝘁𝗵 𝗱𝗮𝗻 𝗺𝗲𝗺𝗯𝘂𝗸𝗮 𝗳𝗼𝗿𝗴𝗲',emoji:'⚒️',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),action=String(ctx.args[0]||'').toLowerCase();if(action==='train'){const lv=Number(u.professions?.blacksmith||1),cost=100+lv*35;if((u.gold||0)<cost)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ʙᴜᴛᴜʜ ${cost} ɢᴏʟᴅ.`,ctx.msg);await ctx.addGold(jid,-cost);await ctx.updateUser(jid,{professions:{...(u.professions||{}),blacksmith:lv+1}});return ctx.reply(ctx.sock,ctx.jid,`> ⚒️ ʙʟᴀᴄᴋꜱᴍɪᴛʜ ɴᴀɪᴋ ᴋᴇ ʟᴠ.${lv+1}.`,ctx.msg)}const lv=Number(u.professions?.blacksmith||1),btn=new ButtonV2(ctx.sock);btn.setTitle('⚒️ 𝗕𝗟𝗔𝗖𝗞𝗦𝗠𝗜𝗧𝗛').setSubtitle(`𝗣𝗿𝗼𝗳𝗲𝘀𝘀𝗶𝗼𝗻 𝗟𝘃.${lv}`).setBody(`ʟᴀᴛɪʜᴀɴ ʙᴇʀɪᴋᴜᴛɴʏᴀ: ${100+lv*35} ɢᴏʟᴅ\nꜰᴏʀɢᴇ ᴛɪᴇʀ ᴛᴇʀʙᴜᴋᴀ ꜱᴇᴛɪᴀᴘ 5 ʟᴇᴠᴇʟ.`).setFooter(ctx.config.botName).setThumbnail(rpgMedia.blacksmithThumbnail).addButton('🔥 Forge',`${ctx.prefix}forge`).addButton('📚 Latihan',`${ctx.prefix}blacksmith train`);await btn.send(ctx.jid,{quoted:ctx.msg})}}
export default plugin
