//---------------------[ LIB: AUTO DEPLOY WEBSITE ] -----------------------\\
import fs from 'node:fs'
import path from 'node:path'
import { deployToVercel, addCustomDomain } from './deployService.js'
import { hasSecret, scrubSecretsFromSettingsFile } from './secretVault.js'
const MARKER=path.resolve('database/data/vercel-dashboard-deploy.json')
let executed=false
export async function autoDeployWebsite(){
  if(executed||!hasSecret('vercelApiKey')||fs.existsSync(MARKER))return null;executed=true
  const result=await deployToVercel({directory:path.resolve('web'),projectName:'elynn-dashboard',allowExisting:true})
  let domain=null
  try{domain=await addCustomDomain({provider:'vercel',projectName:result.projectName,id:result.id,domain:'itselynn.xyz'})}catch(error){domain={error:String(error?.message||error)}}
  fs.mkdirSync(path.dirname(MARKER),{recursive:true});fs.writeFileSync(MARKER,JSON.stringify({deployedAt:new Date().toISOString(),...result,domain},null,2))
  // Sama kayak di httpApiServer.js: scrub ini nulis settings-api.js SETELAH watcher
  // auto-reload aktif, jadi perlu di-suppress biar gak dianggap "file berubah dari
  // luar" dan trigger restart gak terduga.
  globalThis.__elynnSuppressNextSettingsApiWatch = true
  scrubSecretsFromSettingsFile()
  console.log(`[VERCEL] dashboard deployed: ${result.url}`)
  return {...result,domain}
}
export default autoDeployWebsite
