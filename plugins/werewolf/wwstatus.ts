//---------------------[ PLUGIN: WEREWOLF / WWSTATUS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { findWerewolfSessionByPlayer, getWerewolfSession, werewolfStatusText } from '../../database/werewolf.js'
const plugin:PluginDef={command:'wwstatus',aliases:['werewolfstatus'],description:'𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝘀𝘁𝗮𝘁𝘂𝘀 𝘀𝗲𝘀𝗶 𝗪𝗲𝗿𝗲𝘄𝗼𝗹𝗳',emoji:'📊',category:'game',
async run(ctx:PluginCtx){const session=ctx.isGroup(ctx.jid)?getWerewolfSession(ctx.jid):findWerewolfSessionByPlayer(await ctx.normalizeLid(ctx.sender));const text=werewolfStatusText(session);const mentions=session?.players?.map((item:any)=>item.jid)||[];await ctx.sock.sendMessage(ctx.jid,{text,mentions},{quoted:ctx.msg})}}
export default plugin
