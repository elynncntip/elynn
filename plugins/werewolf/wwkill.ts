//---------------------[ PLUGIN: WEREWOLF / WWKILL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { submitWerewolfNightAction } from '../../database/werewolf.js'
const plugin:PluginDef={command:'wwkill',aliases:['wwmakan'],description:'𝗮𝗸𝘀𝗶 𝗺𝗮𝗹𝗮𝗺 𝗪𝗲𝗿𝗲𝘄𝗼𝗹𝗳',emoji:'🐺',category:'game',isPrivate:true,
async run(ctx:PluginCtx){try{const result=await submitWerewolfNightAction(await ctx.normalizeLid(ctx.sender),'kill',ctx.args[0]);await ctx.reply(ctx.sock,ctx.jid,result,ctx.msg)}catch(error:any){await ctx.reply(ctx.sock,ctx.jid,`> ⬣ ${error.message}`,ctx.msg)}}}
export default plugin
