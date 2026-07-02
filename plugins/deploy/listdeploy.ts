//---------------------[ PLUGIN: DEPLOY / LISTDEPLOY ] -----------------------\
import type { PluginDef,PluginCtx } from '../../src/pluginTypes.ts'
import { listDeployments } from '../../database/deployTracker.js'
const plugin:PluginDef={command:'listdeploy',description:'Daftar seluruh project deploy',emoji:'📋',category:'deploy',isOwner:true,async run(ctx:PluginCtx){const rows=listDeployments();if(!rows.length)return ctx.reply(ctx.sock,ctx.jid,'*DAFTAR DEPLOY*\n\nBelum ada project.',ctx.msg);const entries=rows.map((p:any,i:number)=>`${i+1}. *${p.projectName}* [${p.provider}]\n   User: ${p.userJid}\n   URL: ${p.url}\n   Update: ${p.updatedAt}`);let chunk='*DAFTAR DEPLOY*';for(const entry of entries){if((chunk+'\n\n'+entry).length>3500){await ctx.reply(ctx.sock,ctx.jid,chunk,ctx.msg);chunk='*DAFTAR DEPLOY (lanjutan)*'}chunk+=`\n\n${entry}`}if(chunk)await ctx.reply(ctx.sock,ctx.jid,chunk,ctx.msg)}}
export default plugin
