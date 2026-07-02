//---------------------[ PLUGIN: OWNER / RENAMESESSION ] -----------------------\\
import type { PluginDef,PluginCtx } from '../../src/pluginTypes.ts'
import { setSessionName } from '../../lib/sessionManager.js'
const plugin:PluginDef={command:'renamesession',description:'Ubah nama custom session',emoji:'✏️',category:'owner',isOwner:true,async run(ctx:PluginCtx){const [target,...rest]=ctx.args,name=rest.join(' ').trim();if(!target||!name)return ctx.reply(ctx.sock,ctx.jid,`> Format: \`${ctx.prefix}renamesession <nomor> <nama_baru>\``,ctx.msg);const r=setSessionName(target,name);await ctx.reply(ctx.sock,ctx.jid,`> ✅ Session ${r.phone} dinamai *${r.customName}*.`,ctx.msg)}}
export default plugin
