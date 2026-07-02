//---------------------[ PLUGIN: RPG / MISSION ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
const MISSIONS=[{name:'Pemula Tangguh',desc:'Capai level 5',check:(u:any)=>Number(u.level||1)>=5,cmd:'stats'},{name:'Ekonomi Mandiri',desc:'Miliki 2.000 Gold',check:(u:any)=>Number(u.gold||0)>=2000,cmd:'rpgshop'},{name:'Penjelajah',desc:'Selesaikan 3 dungeon',check:(u:any)=>Number(u.dungeonClears||0)>=3,cmd:'dungeon'}]
const plugin:PluginDef={command:'mission',aliases:['missions'],description:'𝗱𝗮𝗳𝘁𝗮𝗿 𝘁𝘂𝗷𝘂𝗮𝗻 𝗽𝗲𝗿𝗸𝗲𝗺𝗯𝗮𝗻𝗴𝗮𝗻 𝗸𝗮𝗿𝗮𝗸𝘁𝗲𝗿',emoji:'🧭',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),btn=new Button(ctx.sock);btn.setTitle('🧭 𝗠𝗜𝗦𝗦𝗜𝗢𝗡𝗦').setBody('ᴛᴜᴊᴜᴀɴ ᴊᴀɴɢᴋᴀ ᴍᴇɴᴇɴɢᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴɢᴀʀᴀʜᴋᴀɴ ᴘᴇʀᴋᴇᴍʙᴀɴɢᴀɴ ᴋᴀʀᴀᴋᴛᴇʀ.').setFooter(ctx.config.botName).addSelection('𝗠𝗶𝘀𝘀𝗶𝗼𝗻').makeSection('𝗣𝗥𝗢𝗚𝗥𝗘𝗦𝗦','𝗔𝗖𝗧𝗜𝗢𝗡');for(const m of MISSIONS)btn.makeRow('',`${m.check(u)?'✅':'⬜'} ${m.name}`,m.desc,`${ctx.prefix}${m.cmd}`);await btn.send(ctx.jid,{quoted:ctx.msg})}}
export default plugin
