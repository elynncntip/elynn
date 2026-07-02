//---------------------[ PLUGIN: WEREWOLF / WWSEER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { submitWerewolfNightAction } from '../../database/werewolf.js'
const plugin:PluginDef={command:'wwseer',aliases:['wwterawang'],description:'𝗮𝗸𝘀𝗶 𝗺𝗮𝗹𝗮𝗺 𝗣𝗲𝗻𝗲𝗿𝗮𝘄𝗮𝗻𝗴',emoji:'🔮',category:'game',isPrivate:true,
async run(ctx:PluginCtx){try{const result=await submitWerewolfNightAction(await ctx.normalizeLid(ctx.sender),'seer',ctx.args[0]);await ctx.reply(ctx.sock,ctx.jid,result,ctx.msg)}catch(error:any){await ctx.reply(ctx.sock,ctx.jid,`> ⬣ ${error.message}`,ctx.msg)}}}
export default plugin
