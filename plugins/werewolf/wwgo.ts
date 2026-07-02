//---------------------[ PLUGIN: WEREWOLF / WWGO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { startWerewolfGame } from '../../database/werewolf.js'
const plugin:PluginDef={command:'wwgo',aliases:['werewolfgo'],description:'𝗺𝗲𝗺𝘂𝗹𝗮𝗶 𝗪𝗲𝗿𝗲𝘄𝗼𝗹𝗳 𝗱𝗮𝗿𝗶 𝗴𝗿𝘂𝗽 𝗹𝗼𝗯𝗯𝘆 𝗯𝗼𝘁',emoji:'▶️',category:'game',isGroup:true,
async run(ctx:PluginCtx){try{await ctx.reactLoading();await startWerewolfGame(ctx.jid,await ctx.normalizeLid(ctx.sender));await ctx.reactDone()}catch(error:any){await ctx.reactDone().catch(()=>{});await ctx.reply(ctx.sock,ctx.jid,`> ⬣ ${error.message}`,ctx.msg)}}}
export default plugin
