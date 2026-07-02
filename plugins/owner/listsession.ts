//---------------------[ PLUGIN: OWNER / LISTSESSION ] -----------------------\\
import type { PluginDef,PluginCtx } from '../../src/pluginTypes.ts'
import { listRuntimeSessions } from '../../lib/sessionManager.js'
const plugin:PluginDef={command:'listsession',description:'Daftar seluruh session WhatsApp',emoji:'📱',category:'owner',isOwner:true,async run(ctx:PluginCtx){const rows=listRuntimeSessions();const text=rows.length?rows.map((s:any,i:number)=>`${i+1}. *${s.customName||s.phone}*\n   ${s.phone} · ${s.connected?'connected':s.status}`).join('\n'):'Belum ada session tambahan.';await ctx.reply(ctx.sock,ctx.jid,`*MULTI SESSION*\n${text}`,ctx.msg)}}
export default plugin
