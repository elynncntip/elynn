//---------------------[ PLUGIN: DEPLOY / DEPLOY ] -----------------------\\
import type { PluginDef,PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { setPendingInput } from '../../lib/interactiveInput.js'
import { stageDeployFile,consumeStaged,discardStaged,acquireDeployLock,releaseDeployLock,acquireProjectLock,releaseProjectLock } from '../../lib/deployWorkflow.js'
import { deployToVercel,deployToNetlify,cleanProjectName } from '../../lib/deployService.js'
import { getDeployment,getUserDeployment,saveDeployment } from '../../database/deployTracker.js'
const plugin:PluginDef={command:'deploy',description:'Deploy satu website ke Vercel atau Netlify',emoji:'🚀',category:'deploy',categoryLabel:'DEPLOY',categoryEmoji:'🚀',cooldown:5000,
async run(ctx:PluginCtx){
  const provider=String(ctx.args[0]||'').toLowerCase(),token=String(ctx.args[1]||'')
  if(!provider){if(getUserDeployment(ctx.sender))return ctx.reply(ctx.sock,ctx.jid,`> Kamu sudah memiliki satu project. Gunakan \`${ctx.prefix}updatedeploy\` untuk memperbaruinya.`,ctx.msg);const staged=await stageDeployFile(ctx);const b=new Button(ctx.sock);b.setTitle('DEPLOY WEBSITE');b.setBody('File siap. Pilih provider deployment.');b.setFooter('Satu project per pengguna; update tidak dibatasi.');b.addSelection('Pilih provider').makeSection('PROVIDER').makeRow('VERCEL','Vercel','Deploy production ke vercel.app',`${ctx.prefix}deploy vercel ${staged}`).makeRow('NETLIFY','Netlify','Deploy production ke netlify.app',`${ctx.prefix}deploy netlify ${staged}`);await b.send(ctx.jid,{quoted:ctx.msg});return}
  if(!['vercel','netlify'].includes(provider)||!token)throw new Error('Pilihan provider tidak valid')
  if(getUserDeployment(ctx.sender))throw new Error(`Kamu sudah memiliki project. Gunakan ${ctx.prefix}updatedeploy`)
  setPendingInput({sender:ctx.sender,jid:ctx.jid,label:`deploy-${provider}`,ttlMs:10*60_000,handler:async next=>{const projectName=cleanProjectName(String(next.body||'').trim());if(projectName==='elynn-dashboard')throw new Error('Nama project tersebut dicadangkan untuk dashboard bot');const userLock=acquireDeployLock(ctx.sender);let projectLock='',item:any=null;try{projectLock=acquireProjectLock(provider,projectName);if(getUserDeployment(ctx.sender))throw new Error(`Kamu sudah memiliki project. Gunakan ${ctx.prefix}updatedeploy`);if(getDeployment(projectName))throw new Error('Nama project sudah digunakan oleh deployment lain');item=consumeStaged(token,ctx.sender);await next.reply(next.sock,next.jid,`> ⏳ Deploy *${projectName}* ke ${provider}...`,next.msg);const result=provider==='vercel'?await deployToVercel({directory:item.siteDir,projectName}):await deployToNetlify({directory:item.siteDir,projectName});saveDeployment({...result,userJid:ctx.sender});await next.reply(next.sock,next.jid,[`> ✅ *DEPLOY BERHASIL*`,`Provider: ${provider}`,`Project: ${result.projectName}`,`URL utama: ${result.url}`,`URL canonical: ${result.canonicalUrl}`,`Status: ${result.status}`,`Gunakan ${ctx.prefix}updatedeploy untuk update isi.`].join('\n'),next.msg)}finally{if(item)discardStaged(item);if(projectLock)releaseProjectLock(projectLock);releaseDeployLock(userLock)}}})
  await ctx.reply(ctx.sock,ctx.jid,'Ketik username/nama project (huruf kecil, angka, tanda minus):',ctx.msg)
}}
export default plugin
