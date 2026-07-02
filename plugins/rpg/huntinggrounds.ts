//---------------------[ PLUGIN: RPG / HUNTINGGROUNDS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
const GROUNDS=[{name:'Meadow',level:1,cmd:'hunt'},{name:'Mist Forest',level:8,cmd:'adventure'},{name:'Crimson Cave',level:15,cmd:'dungeon cave'},{name:'Abyss Gate',level:30,cmd:'bossfight'}]
const plugin:PluginDef={command:'huntinggrounds',aliases:['huntzone'],description:'𝗺𝗲𝗺𝗶𝗹𝗶𝗵 𝘄𝗶𝗹𝗮𝘆𝗮𝗵 𝗯𝗲𝗿𝗯𝘂𝗿𝘂 𝘀𝗲𝘀𝘂𝗮𝗶 𝗹𝗲𝘃𝗲𝗹',emoji:'🏹',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid);const btn=new Button(ctx.sock);btn.setTitle('🏹 𝗛𝗨𝗡𝗧𝗜𝗡𝗚 𝗚𝗥𝗢𝗨𝗡𝗗𝗦').setBody(`ʟᴇᴠᴇʟ ᴋᴀᴍᴜ: *${u.level||1}*\nᴡɪʟᴀʏᴀʜ ᴛᴇʀᴋᴜɴᴄɪ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪᴍᴀꜱᴜᴋɪ.`).setFooter(ctx.config.botName).addSelection('𝗣𝗶𝗹𝗶𝗵 𝘄𝗶𝗹𝗮𝘆𝗮𝗵').makeSection('𝗔𝗥𝗘𝗔 𝗕𝗘𝗥𝗕𝗨𝗥𝗨','𝗟𝗘𝗩𝗘𝗟');for(const z of GROUNDS)btn.makeRow('',`${(u.level||1)>=z.level?'✅':'🔒'} ${z.name}`,`𝗠𝗶𝗻𝗶𝗺𝗮𝗹 𝗹𝗲𝘃𝗲𝗹 ${z.level}`,`${ctx.prefix}${(u.level||1)>=z.level?z.cmd:'stats'}`);await btn.send(ctx.jid,{quoted:ctx.msg})}}
export default plugin
