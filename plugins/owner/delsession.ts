//---------------------[ PLUGIN: OWNER / DELSESSION ] -----------------------\\
import type { PluginDef,PluginCtx } from '../../src/pluginTypes.ts'
import { deleteSession } from '../../lib/sessionManager.js'
const plugin:PluginDef={command:'delsession',description:'Disconnect dan hapus session',emoji:'🗑️',category:'owner',isOwner:true,async run(ctx:PluginCtx){const q=ctx.text.trim();if(!q)return ctx.reply(ctx.sock,ctx.jid,`> Format: \`${ctx.prefix}delsession <nomor_atau_nama>\``,ctx.msg);const r=await deleteSession(q);await ctx.reply(ctx.sock,ctx.jid,`> ✅ Session *${r.customName||r.phone}* dihapus.`,ctx.msg)}}
export default plugin
