//---------------------[ PLUGIN: DEPLOY / UPDATEDEPLOY ] -----------------------\\
import type { PluginDef,PluginCtx } from '../../src/pluginTypes.ts'
import { stageDeployFile,consumeStaged,discardStaged,acquireDeployLock,releaseDeployLock } from '../../lib/deployWorkflow.js'
import { updateDeployment } from '../../lib/deployService.js'
import { getUserDeployment,saveDeployment } from '../../database/deployTracker.js'
const plugin:PluginDef={command:'updatedeploy',description:'Update isi project website milik pengguna',emoji:'♻️',category:'deploy',cooldown:5000,async run(ctx:PluginCtx){const record=getUserDeployment(ctx.sender);if(!record)throw new Error(`Belum ada project. Gunakan ${ctx.prefix}deploy terlebih dahulu`);const token=await stageDeployFile(ctx);const lock=acquireDeployLock(ctx.sender);let item:any=null;try{item=consumeStaged(token,ctx.sender);await ctx.reply(ctx.sock,ctx.jid,`> ⏳ Memperbarui *${record.projectName}*...`,ctx.msg);const result=await updateDeployment({provider:record.provider,directory:item.siteDir,projectName:record.projectName,id:record.id});saveDeployment({...record,...result,userJid:ctx.sender});await ctx.reply(ctx.sock,ctx.jid,`> ✅ Project diperbarui.\nURL: ${result.url}\nCanonical: ${result.canonicalUrl}\nStatus: ${result.status}`,ctx.msg)}finally{if(item)discardStaged(item);releaseDeployLock(lock)}}}
export default plugin
