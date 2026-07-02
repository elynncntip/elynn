//---------------------[ LIB: DEPLOY SERVICE ] -----------------------\\

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import axios from 'axios'
import { ZipArchive } from 'archiver'
import { getSecret } from './secretVault.js'

const VERCEL_API = 'https://api.vercel.com'
const NETLIFY_API = 'https://api.netlify.com/api/v1'
function cleanProjectName(value) {
  const name = String(value || '').toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(name)) throw new Error('Nama project hanya boleh berisi huruf kecil, angka, dan tanda minus')
  return name
}
function auth(provider) {
  const token = getSecret(provider === 'vercel' ? 'vercelApiKey' : 'netlifyToken')
  if (!token) throw new Error(`Token ${provider} belum dikonfigurasi`)
  return token
}
function walkFiles(root) {
  const files=[]
  const visit=dir=>{ for(const entry of fs.readdirSync(dir,{withFileTypes:true})) { const full=path.join(dir,entry.name); if(entry.isDirectory())visit(full); else if(entry.isFile()) files.push({full,relative:path.relative(root,full).split(path.sep).join('/')}) } }
  visit(root); return files
}
async function zipDirectory(root) {
  const outputPath=path.join(os.tmpdir(),`elynn-deploy-${crypto.randomUUID()}.zip`)
  await new Promise((resolve,reject)=>{
    const output=fs.createWriteStream(outputPath); const archive=new ZipArchive({zlib:{level:9}})
    output.on('close',resolve); output.on('error',reject); archive.on('error',reject)
    archive.pipe(output); archive.directory(root,false); archive.finalize()
  })
  return outputPath
}
function vercelHeaders(extra={}){ return { Authorization:`Bearer ${auth('vercel')}`, ...extra } }
function netlifyHeaders(extra={}){ return { Authorization:`Bearer ${auth('netlify')}`, ...extra } }
async function mapLimit(items,limit,worker){
  const output=new Array(items.length);let cursor=0
  const runners=Array.from({length:Math.min(Math.max(1,limit),items.length)},async()=>{for(;;){const index=cursor++;if(index>=items.length)return;output[index]=await worker(items[index],index)}})
  await Promise.all(runners);return output
}
async function uploadVercelFiles(directory){
  const entries=walkFiles(directory)
  if(!entries.length)throw new Error('Folder website kosong')
  return mapLimit(entries,4,async({full,relative})=>{
    const data=fs.readFileSync(full);const sha=crypto.createHash('sha1').update(data).digest('hex')
    await axios.post(`${VERCEL_API}/v2/files`,data,{headers:vercelHeaders({'Content-Type':'application/octet-stream','Content-Length':data.length,'x-vercel-digest':sha}),timeout:120_000,maxBodyLength:Infinity,maxContentLength:Infinity})
    return {file:relative,sha,size:data.length}
  })
}
async function assertVercelProjectAvailable(name){
  try{await axios.get(`${VERCEL_API}/v9/projects/${encodeURIComponent(name)}`,{headers:vercelHeaders(),timeout:30_000});throw new Error(`Project Vercel ${name} sudah ada; pilih nama lain`)}catch(error){if(error?.response?.status===404)return;if(String(error?.message||'').includes('sudah ada; pilih nama lain'))throw error;throw error}
}

export async function deployToVercel({ directory, projectName, target='production', allowExisting=false }) {
  const name=cleanProjectName(projectName)
  if(!allowExisting)await assertVercelProjectAvailable(name)
  const files=await uploadVercelFiles(directory)
  const response=await axios.post(`${VERCEL_API}/v13/deployments`,{
    name, project:name, target, files,
    projectSettings:{ framework:null }
  },{headers:vercelHeaders({'Content-Type':'application/json'}),timeout:120_000,maxBodyLength:Infinity,maxContentLength:Infinity})
  const d=response.data
  return { provider:'vercel', id:d.id, projectId:d.projectId||'', projectName:name, url:`https://${d.url}`, canonicalUrl:`https://${d.url}`, status:d.readyState||d.status||'QUEUED', raw:d }
}
export async function deployToNetlify({ directory, projectName, siteId='' }) {
  const name=cleanProjectName(projectName); auth('netlify')
  let site,createdNew=false
  if(siteId) {
    site=(await axios.get(`${NETLIFY_API}/sites/${encodeURIComponent(siteId)}`,{headers:netlifyHeaders(),timeout:30_000})).data
  } else {
    site=(await axios.post(`${NETLIFY_API}/sites`,{name},{headers:netlifyHeaders({'Content-Type':'application/json'}),timeout:30_000})).data
    createdNew=true
  }
  const zipPath=await zipDirectory(directory)
  try {
    const response=await axios.post(`${NETLIFY_API}/sites/${encodeURIComponent(site.id)}/deploys?production=true`,fs.createReadStream(zipPath),{
      headers:netlifyHeaders({'Content-Type':'application/zip'}),timeout:120_000,maxBodyLength:Infinity,maxContentLength:Infinity
    })
    const d=response.data
    return { provider:'netlify', id:site.id, deployId:d.id, projectName:site.name||name, url:site.ssl_url||site.url||`https://${name}.netlify.app`, canonicalUrl:d.deploy_ssl_url||d.deploy_url||site.ssl_url||site.url, status:d.state||'uploading', raw:d }
  } catch(error) {
    if(createdNew&&site?.id)await axios.delete(`${NETLIFY_API}/sites/${encodeURIComponent(site.id)}`,{headers:netlifyHeaders(),timeout:30_000}).catch(()=>{})
    throw error
  } finally { fs.rmSync(zipPath,{force:true}) }
}
export async function updateDeployment({ provider, directory, projectName, id }) {
  return provider==='vercel' ? deployToVercel({directory,projectName,allowExisting:true}) : deployToNetlify({directory,projectName,siteId:id})
}
export async function addCustomDomain({ provider, projectName, id, domain }) {
  const clean=String(domain||'').toLowerCase().trim().replace(/^https?:\/\//,'').replace(/\/$/,'')
  if(!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(clean)) throw new Error('Domain tidak valid')
  if(provider==='vercel') {
    let domainData
    try {
      domainData=(await axios.post(`${VERCEL_API}/v10/projects/${encodeURIComponent(projectName)}/domains`,{name:clean},{headers:vercelHeaders(),timeout:30_000})).data
    } catch(error) {
      if(![400,409].includes(Number(error?.response?.status)))throw error
      domainData=(await axios.get(`${VERCEL_API}/v9/projects/${encodeURIComponent(projectName)}/domains/${encodeURIComponent(clean)}`,{headers:vercelHeaders(),timeout:30_000})).data
    }
    let configData={}
    try { configData=(await axios.get(`${VERCEL_API}/v6/domains/${encodeURIComponent(clean)}/config`,{params:{projectIdOrName:projectName},headers:vercelHeaders(),timeout:30_000})).data||{} } catch {}
    const recommended=[]
    for(const row of configData.recommendedCNAME||[])if(row?.value)recommended.push({type:'CNAME',name:clean,value:row.value,rank:row.rank})
    for(const row of configData.recommendedIPv4||[]){const values=Array.isArray(row?.value)?row.value:[row?.value];for(const value of values)if(value)recommended.push({type:'A',name:clean,value,rank:row.rank})}
    return {domain:clean,verified:Boolean(domainData?.verified),verification:domainData?.verification||[],recommended,configuration:configData,raw:domainData}
  }
  const r=await axios.patch(`${NETLIFY_API}/sites/${encodeURIComponent(id)}`,{custom_domain:clean},{headers:netlifyHeaders({'Content-Type':'application/json'}),timeout:30_000})
  const target=r.data?.default_domain||`${projectName}.netlify.app`
  return {domain:clean,verified:Boolean(r.data?.ssl),verification:[],recommended:[{type:'CNAME/ALIAS',name:clean,value:target}],raw:r.data}
}
export async function getDomainStatus({provider,projectName,id,domain}) {
  if(provider==='vercel') {
    let data=(await axios.get(`${VERCEL_API}/v9/projects/${encodeURIComponent(projectName)}/domains/${encodeURIComponent(domain)}`,{headers:vercelHeaders(),timeout:30_000})).data
    if(!data?.verified){
      try{data=(await axios.post(`${VERCEL_API}/v9/projects/${encodeURIComponent(projectName)}/domains/${encodeURIComponent(domain)}/verify`,null,{headers:vercelHeaders(),timeout:30_000})).data}catch(error){if(![400,409].includes(Number(error?.response?.status)))throw error}
    }
    return {verified:Boolean(data?.verified),raw:data}
  }
  let r=await axios.get(`${NETLIFY_API}/sites/${encodeURIComponent(id)}`,{headers:netlifyHeaders(),timeout:30_000})
  const assigned=[r.data?.custom_domain,...(Array.isArray(r.data?.domain_aliases)?r.data.domain_aliases:[])].filter(Boolean).includes(domain)
  let sslHost=''
  try{sslHost=new URL(String(r.data?.ssl_url||'')).hostname}catch{}
  let active=assigned&&(sslHost===domain||r.data?.ssl===true)
  if(assigned&&!active){
    try{await axios.post(`${NETLIFY_API}/sites/${encodeURIComponent(id)}/ssl`,null,{headers:netlifyHeaders(),timeout:30_000});r=await axios.get(`${NETLIFY_API}/sites/${encodeURIComponent(id)}`,{headers:netlifyHeaders(),timeout:30_000});try{sslHost=new URL(String(r.data?.ssl_url||'')).hostname}catch{}active=(sslHost===domain||r.data?.ssl===true)}catch(error){if(![400,404,409,422].includes(Number(error?.response?.status)))throw error}
  }
  return {verified:active,raw:r.data}
}
export async function deleteRemoteDeployment(record) {
  if(record.provider==='vercel') {
    await axios.delete(`${VERCEL_API}/v9/projects/${encodeURIComponent(record.projectName)}`,{headers:vercelHeaders(),timeout:30_000})
  } else {
    await axios.delete(`${NETLIFY_API}/sites/${encodeURIComponent(record.id)}`,{headers:netlifyHeaders(),timeout:30_000})
  }
  return true
}
export async function getDeploymentStats(record) {
  if(record.provider==='vercel') {
    const r=await axios.get(`${VERCEL_API}/v6/deployments`,{params:{projectId:record.projectId||record.projectName,limit:10},headers:vercelHeaders(),timeout:30_000})
    const deployments=r.data?.deployments||[]
    return {provider:'vercel',projectName:record.projectName,totalDeployments:deployments.length,latest:deployments[0]||null,pageViews:null,bandwidth:null,note:'Page views dan bandwidth memerlukan produk Analytics/observability yang sesuai pada akun Vercel.'}
  }
  const [siteR,deployR]=await Promise.all([
    axios.get(`${NETLIFY_API}/sites/${encodeURIComponent(record.id)}`,{headers:netlifyHeaders(),timeout:30_000}),
    axios.get(`${NETLIFY_API}/sites/${encodeURIComponent(record.id)}/deploys`,{params:{per_page:10},headers:netlifyHeaders(),timeout:30_000})
  ])
  const deps=Array.isArray(deployR.data)?deployR.data:[]
  return {provider:'netlify',projectName:record.projectName,totalDeployments:deps.length,latest:deps[0]||null,pageViews:null,bandwidth:siteR.data?.bandwidth||null,note:'Page views tidak tersedia melalui endpoint site dasar pada semua paket Netlify.'}
}
export { cleanProjectName, walkFiles }
export default {deployToVercel,deployToNetlify,updateDeployment,addCustomDomain,getDomainStatus,deleteRemoteDeployment,getDeploymentStats}
