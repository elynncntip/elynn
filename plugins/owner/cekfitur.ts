//---------------------[ PLUGIN: OWNER / CEKFITUR ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

type HealthState='ok'|'slow'|'partial'|'fail'|'skip'
type CheckResult={state?:Exclude<HealthState,'fail'|'skip'>,detail?:string}
type Check={name:string,skip?:string,run:()=>Promise<CheckResult|void>}
const base=(v:any)=>String(v||'').replace(/\/$/,'')
function errorText(e:any){return String(e?.response?.data?.message||e?.response?.data?.error||e?.response?.statusText||e?.message||e).replace(/\s+/g,' ').slice(0,160)}
async function execute(check:Check){
  if(check.skip)return{name:check.name,state:'skip' as HealthState,ms:0,detail:check.skip}
  const start=Date.now()
  try{
    const result=await check.run()||{}
    const ms=Date.now()-start
    const state:HealthState=result.state==='partial'?'partial':ms>2500?'slow':'ok'
    return{name:check.name,state,ms,detail:result.detail||(state==='slow'?'Respons di atas 2500 ms':'Sehat')}
  }catch(e){return{name:check.name,state:'fail' as HealthState,ms:Date.now()-start,detail:errorText(e)}}
}
async function pool<T,R>(items:T[],limit:number,worker:(item:T)=>Promise<R>){const out:R[]=[];let index=0;async function one(){while(index<items.length){const i=index++;out[i]=await worker(items[i])}}await Promise.all(Array.from({length:Math.min(limit,items.length)},one));return out}
function requireSuccess(response:any,label='provider'){if(response.status<200||response.status>=300)throw new Error(`${label} HTTP ${response.status}`);return response}

const plugin:PluginDef={command:'cekfitur',aliases:['healthcheck','cekapi'],description:'Health check endpoint dan provider bot',emoji:'🩺',category:'owner',isOwner:true,
async run(ctx:PluginCtx){
  await ctx.reply(ctx.sock,ctx.jid,'> ⏳ Menjalankan health check read-only terhadap provider yang dikonfigurasi...',ctx.msg)
  const a=ctx.axios,c=ctx.config,timeout=12_000
  const gateway=async(url:string,options:any={})=>{const r=await a.request({url,method:'GET',timeout,validateStatus:(s:number)=>s>=200&&s<500,...options});if(r.status>=500)throw new Error(`HTTP ${r.status}`);return{state:'partial' as const,detail:`Gateway merespons HTTP ${r.status}; autentikasi/fitur tidak diuji agar tidak mengubah data atau memakai kuota`}}
  const rangedAsset=async(url:string)=>{const r=await a.get(url,{headers:{Range:'bytes=0-0'},responseType:'arraybuffer',timeout,maxContentLength:512*1024,validateStatus:(s:number)=>s===200||s===206});requireSuccess(r,'asset');return{detail:`Asset dapat diakses (HTTP ${r.status})`}}
  const checks:Check[]=[
    {name:'Dashboard token',skip:!c.dashboardToken?'DASHBOARD_TOKEN kosong':undefined,run:async()=>({detail:'Token dashboard termuat di memori'})},
    {name:'Vercel',skip:!c.vercelApiKey?'token kosong':undefined,run:async()=>{const r=await a.get('https://api.vercel.com/v2/user',{headers:{Authorization:`Bearer ${c.vercelApiKey}`},timeout});requireSuccess(r,'Vercel');return{detail:'Token valid; endpoint user read-only sehat'}}},
    {name:'Netlify',skip:!c.netlifyToken?'token kosong':undefined,run:async()=>{const r=await a.get('https://api.netlify.com/api/v1/user',{headers:{Authorization:`Bearer ${c.netlifyToken}`},timeout});requireSuccess(r,'Netlify');return{detail:'Token valid; endpoint user read-only sehat'}}},
    {name:'Pakasir',skip:!c.pakasir?.projectSlug||!c.pakasir?.apiKey?'credential belum lengkap':undefined,run:async()=>{const r=await a.get(`${base(c.pakasir.apiBase)}/transactiondetail`,{params:{project:c.pakasir.projectSlug,order_id:'elynn-healthcheck-readonly',amount:1,api_key:c.pakasir.apiKey},timeout});requireSuccess(r,'Pakasir');return{state:'partial',detail:'Endpoint detail transaksi merespons; order dummy tidak membuat transaksi'}}},
    {name:'Alight Motion',skip:'Tidak ada endpoint health/read-only yang aman; /send dan /verif mengubah alur produksi',run:async()=>{}},
    {name:'DigitalOcean',skip:!c.digitalOcean?.token?'token kosong':undefined,run:async()=>{const r=await a.get(`${base(c.digitalOcean.apiBase)}/account`,{headers:{Authorization:`Bearer ${c.digitalOcean.token}`},timeout});requireSuccess(r,'DigitalOcean');return{detail:'GET /v2/account berhasil'}}},
    {name:'Cloudflare',skip:!c.cloudflare?.apiToken?'token kosong':undefined,run:async()=>{const r=await a.get(`${base(c.cloudflare.apiBase)}/user/tokens/verify`,{headers:{Authorization:`Bearer ${c.cloudflare.apiToken}`},timeout});requireSuccess(r,'Cloudflare');if(r.data?.success===false)throw new Error(r.data?.errors?.[0]?.message||'Token Cloudflare tidak valid');return{detail:'Token Cloudflare terverifikasi'}}},
    {name:'Cuki',skip:!c.cuki?.apiKey?'API key kosong':undefined,run:async()=>{const r=await a.get(`${base(c.cuki.apiBase)}/check/npm`,{params:{apikey:c.cuki.apiKey,packageName:'axios'},timeout});requireSuccess(r,'Cuki');return{detail:'Endpoint check/npm read-only berhasil'}}},
    {name:'AutoAI GPT-5 Mini',skip:!c.autoAi?.apiKey?'token kosong':undefined,run:async()=>{const r=await a.post(`${base(c.autoAi.apiBase)}/chat/completions`,{model:c.autoAi.model||'gpt-5-mini',messages:[{role:'user',content:'Balas OK'}],max_tokens:2,temperature:0},{headers:{Authorization:`Bearer ${c.autoAi.apiKey}`,'Content-Type':'application/json'},timeout});requireSuccess(r,'AutoAI');if(!r.data?.choices?.[0]?.message?.content)throw new Error('response completion kosong');return{detail:`Model ${c.autoAi.model||'gpt-5-mini'} merespons`}}},
    {name:'AutoAI fallback Claude',run:async()=>{const r=await a.get(c.autoAi?.fallbackUrl||'https://api.lexcode.biz.id/api/ai/claude/4-7-opus',{params:{text:'Balas OK'},timeout});requireSuccess(r,'Claude fallback');return{detail:'Fallback AI merespons'}}},
    {name:'SurfSense',run:()=>gateway(base(c.surfsense.apiBase),{method:'OPTIONS'})},
    {name:'NeoXR',skip:!c.neoxr?.apiKey?'API key kosong':undefined,run:async()=>{const r=await a.get(`${base(c.neoxr.apiBase)}/npmstalk`,{params:{username:'sindresorhus',apikey:c.neoxr.apiKey},timeout});requireSuccess(r,'NeoXR');if(r.data?.status===false)throw new Error(r.data?.message||'NeoXR menolak request');return{detail:'Endpoint npmstalk read-only berhasil'}}},
    {name:'Firefly',skip:!c.firefly?.apiKey?'API key kosong':undefined,run:()=>gateway(base(c.firefly.apiBase),{params:{apikey:c.firefly.apiKey}})},
    {name:'Ikyy',run:async()=>{const r=await a.get(`${base(c.ikyy.apiBase)}/search/ytplayv2`,{params:{q:'Elynn health check'},headers:{'User-Agent':'ElynnBot-HealthCheck'},timeout});requireSuccess(r,'Ikyy');return{detail:'Pencarian YouTube read-only berhasil'}}},
    {name:'OpenWeather',skip:!c.openWeather?.apiKey?'API key kosong':undefined,run:async()=>{const r=await a.get(`${base(c.openWeather.apiBase)}/weather`,{params:{q:'Jakarta',appid:c.openWeather.apiKey,units:'metric'},timeout});requireSuccess(r,'OpenWeather');return{detail:'Cuaca Jakarta berhasil dibaca'}}},
    {name:'JagoanProject',skip:!c.jagoanProject?.bearerToken?'token kosong':undefined,run:()=>gateway(base(c.jagoanProject.apiBase),{headers:{Authorization:`Bearer ${c.jagoanProject.bearerToken}`}})},
    {name:'MoonDrowend CDN',skip:!c.moonDrowend?.apiKey?'API key kosong':undefined,run:()=>gateway(base(c.moonDrowend.apiBase),{headers:{'X-API-Key':c.moonDrowend.apiKey}})},
    {name:'ImgBB',skip:'API hanya menyediakan upload; health check tidak mengunggah file produksi',run:async()=>{}},
    {name:'Shinzu',run:()=>gateway(base(c.shinzu.apiBase))},
    {name:'InstantCoder',run:()=>gateway(`${base(c.instantCoder.apiBase)}/generateCode`,{method:'OPTIONS'})},
    {name:'Nexray TrackIP',run:async()=>{const r=await a.get(`${base(c.nexray.apiBase)}/tools/trackip`,{params:{target:'8.8.8.8'},timeout});requireSuccess(r,'Nexray');return{detail:'Endpoint trackip read-only berhasil'}}},
    {name:'Pterodactyl',skip:!c.panel?.url||!c.panel?.api_key_app?'credential belum lengkap':undefined,run:async()=>{const r=await a.get(`${base(c.panel.url)}/api/application/servers`,{params:{per_page:1},headers:{Authorization:`Bearer ${c.panel.api_key_app}`,Accept:'application/json'},timeout});requireSuccess(r,'Pterodactyl');return{detail:'Application API /servers berhasil'}}},
    {name:'Roboflow',skip:!c.roboflowApiKey?'API key kosong':'Project/model inference tidak dikonfigurasi; test inference dummy berpotensi memakai kuota',run:async()=>{}},
    {name:'Dramabox',run:()=>gateway(base(c.randomFeatures?.dramaboxBase))},
    {name:'Donghua',run:()=>gateway(base(c.randomFeatures?.donghuaBase))},
    {name:'Meme Presiden asset',run:()=>rangedAsset(String(c.randomFeatures?.memePresidenUrl||''))},
    {name:'Cosplay asset',run:()=>rangedAsset(String(c.randomFeatures?.cosplayUrl||''))},
    {name:'Pixel Dialogue asset',run:()=>rangedAsset(String(c.randomFeatures?.pixelDialogueBackground||''))}
  ]
  const result=await pool(checks,4,execute)
  const icon=(s:HealthState)=>s==='ok'?'✅':s==='slow'||s==='partial'?'⚠️':s==='skip'?'⏭️':'❌'
  const lines=result.map(r=>`${icon(r.state)} *${r.name}* — ${r.state==='skip'?r.detail:`${r.ms} ms · ${r.detail}`}`)
  const summary={ok:result.filter(r=>r.state==='ok').length,warn:result.filter(r=>r.state==='slow'||r.state==='partial').length,fail:result.filter(r=>r.state==='fail').length,skip:result.filter(r=>r.state==='skip').length}
  const header=`*HEALTH CHECK SELESAI*\n✅ ${summary.ok} · ⚠️ ${summary.warn} · ❌ ${summary.fail} · ⏭️ ${summary.skip}\n⚠️ = lambat atau hanya gateway yang dapat diuji tanpa efek samping\nThreshold lambat: 2500 ms\n\n`
  let chunk=header;for(const line of lines){if((chunk+'\n'+line).length>3500){await ctx.reply(ctx.sock,ctx.jid,chunk,ctx.msg);chunk=''}chunk+=(chunk?'\n':'')+line}if(chunk)await ctx.reply(ctx.sock,ctx.jid,chunk,ctx.msg)
}}
export default plugin
