//---------------------[ PLUGIN: WEREWOLF / WWPROTECT ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { submitWerewolfNightAction } from '../../database/werewolf.js'
const plugin:PluginDef={command:'wwprotect',aliases:['wwlindungi'],description:'𝗮𝗸𝘀𝗶 𝗺𝗮𝗹𝗮𝗺 𝗣𝗲𝗹𝗶𝗻𝗱𝘂𝗻𝗴',emoji:'🛡️',category:'game',isPrivate:true,
async run(ctx:PluginCtx){try{const result=await submitWerewolfNightAction(await ctx.normalizeLid(ctx.sender),'protect',ctx.args[0]);await ctx.reply(ctx.sock,ctx.jid,result,ctx.msg)}catch(error:any){await ctx.reply(ctx.sock,ctx.jid,`> ⬣ ${error.message}`,ctx.msg)}}}
export default plugin
