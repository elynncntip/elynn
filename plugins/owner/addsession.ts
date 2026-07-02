//---------------------[ PLUGIN: OWNER / ADDSESSION ] -----------------------\\
import type { PluginDef,PluginCtx } from '../../src/pluginTypes.ts'
import { startSession } from '../../lib/sessionManager.js'
const plugin:PluginDef={command:'addsession',description:'Tambah session WhatsApp dengan pairing code',emoji:'➕',category:'owner',isOwner:true,async run(ctx:PluginCtx){const phone=String(ctx.args[0]||'');if(!phone)return ctx.reply(ctx.sock,ctx.jid,`> Format: \`${ctx.prefix}addsession 628xxx [nama]\``,ctx.msg);const customName=ctx.args.slice(1).join(' ').trim()||undefined;const r=await startSession(phone,{customName});await ctx.reply(ctx.sock,ctx.jid,r.pairingCode?`> ✅ Pairing code untuk *${r.phone}*: \`${r.pairingCode}\`\nMasukkan melalui menu Perangkat Tertaut WhatsApp.`:`> ✅ Session ${r.phone} sudah terdaftar/terhubung.`,ctx.msg)}}
export default plugin
