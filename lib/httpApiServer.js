//---------------------[ LIB: DASHBOARD HTTP API ] -----------------------\\

import http from 'node:http'
import crypto from 'node:crypto'
import config from '../settings/settings.js'
import { getSecret, scrubSecretsFromSettingsFile } from './secretVault.js'
import { getPrimarySocket, getRuntimeStats, broadcastToAllGroups } from './runtimeControl.js'
import { startSession, getSessionStatus, listRuntimeSessions } from './sessionManager.js'
import { startQuickTunnel } from './quickTunnel.js'

const requestsByIp=new Map(); const blacklist=new Map(); let server=null
const WINDOW_MS=60_000, LIMIT=30, BURST_WINDOW=10_000, BURST_LIMIT=18, BLOCK_MS=10*60_000, MAX_BODY=10*1024
function ipOf(req){ const source=config.dashboardTrustProxy?req.headers['x-forwarded-for']:req.socket.remoteAddress;return String(source||req.socket.remoteAddress||'unknown').split(',')[0].trim() }
function corsOrigin(req){ const origin=String(req.headers.origin||''); return config.dashboardAllowedOrigins?.includes(origin)?origin:'' }
function send(req,res,status,payload){ const origin=corsOrigin(req); if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin')} res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.statusCode=status;res.end(JSON.stringify(payload)) }
function safeEqual(a,b){ const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||'')); return x.length===y.length&&x.length>0&&crypto.timingSafeEqual(x,y) }
function authorized(req){ const bearer=String(req.headers.authorization||'').replace(/^Bearer\s+/i,''); const token=String(req.headers['x-dashboard-token']||bearer); return safeEqual(token,getSecret('dashboardToken')) }
function allowRequest(req,res){
  const ip=ipOf(req),now=Date.now(),blockedUntil=Number(blacklist.get(ip)||0)
  if(blockedUntil>now){send(req,res,429,{ok:false,error:'IP diblokir sementara karena pola request berlebihan'});return false}
  if(blockedUntil)blacklist.delete(ip)
  const recent=(requestsByIp.get(ip)||[]).filter(t=>now-t<WINDOW_MS); recent.push(now);requestsByIp.set(ip,recent)
  const burst=recent.filter(t=>now-t<BURST_WINDOW).length
  if(burst>BURST_LIMIT){blacklist.set(ip,now+BLOCK_MS);send(req,res,429,{ok:false,error:'Pola abuse terdeteksi; IP diblokir 10 menit'});return false}
  if(recent.length>LIMIT){send(req,res,429,{ok:false,error:'Rate limit 30 request per menit terlampaui'});return false}
  return true
}
async function readJson(req){
  return new Promise((resolve,reject)=>{
    let size=0,settled=false,overflow=false;const chunks=[]
    const finishError=error=>{if(settled)return;settled=true;reject(error)}
    req.setTimeout(10_000,()=>finishError(Object.assign(new Error('Request timeout'),{status:408})))
    req.on('data',chunk=>{
      if(overflow)return
      size+=chunk.length
      if(size>MAX_BODY){overflow=true;chunks.length=0;finishError(Object.assign(new Error('Request body terlalu besar'),{status:413}));return}
      chunks.push(chunk)
    })
    req.on('end',()=>{
      if(settled||overflow)return
      settled=true
      if(!chunks.length)return resolve({})
      try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{reject(Object.assign(new Error('JSON tidak valid'),{status:400}))}
    })
    req.on('error',finishError)
    req.on('aborted',()=>finishError(Object.assign(new Error('Request dibatalkan'),{status:400})))
  })
}
async function eventLoopLatencyMs(){const started=process.hrtime.bigint();await new Promise(resolve=>setImmediate(resolve));return Number(process.hrtime.bigint()-started)/1e6}

export function getHttpApiServer(){return server}
export async function startHttpApiServer(){
  if(server)return server
  const token=getSecret('dashboardToken')
  if(!token){console.warn('[DASHBOARD API] DASHBOARD_TOKEN kosong; server API tidak dijalankan.');return null}
  // Scrub ini jalan SETELAH auto-reload watcher di index.js udah aktif (beda dari
  // scrub awal pas boot yang jalan sebelum watcher dipasang) — nulis file settings-api.js
  // di sini bakal kedetect watcher sebagai "file berubah dari luar" dan trigger
  // process.exit(0) tak terduga tiap kali dashboard API start. Flag ini bikin watcher
  // ngabaikan SATU perubahan mtime berikutnya (yaitu tulisan dari scrub ini sendiri).
  globalThis.__elynnSuppressNextSettingsApiWatch = true
  scrubSecretsFromSettingsFile()
  server=http.createServer(async(req,res)=>{
    try{
      const origin=String(req.headers.origin||''); if(origin&&!corsOrigin(req))return send(req,res,403,{ok:false,error:'Origin tidak diizinkan'})
      if(!allowRequest(req,res))return
      if(req.method==='OPTIONS'){const allowed=corsOrigin(req);if(allowed){res.setHeader('Access-Control-Allow-Origin',allowed);res.setHeader('Vary','Origin')}res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, X-Dashboard-Token, X-Client-Time');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Max-Age','600');res.statusCode=204;return res.end()}
      if(!authorized(req))return send(req,res,401,{ok:false,error:'Token dashboard tidak valid'})
      const url=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`)
      if(req.method==='GET'&&url.pathname==='/status'){
        const stats=getRuntimeStats(),sock=getPrimarySocket(),pingMs=await eventLoopLatencyMs();return send(req,res,200,{ok:true,botName:config.botName,connected:Boolean(sock?.user),botJid:sock?.user?.id||'',pingMs:Number(pingMs.toFixed(2)),uptimeSeconds:stats.uptimeSeconds,memory:stats.memory,cpuPercent:stats.cpuPercent,activeConnections:stats.activeConnections})
      }
      if(req.method==='POST'&&url.pathname==='/pairing/request'){
        const body=await readJson(req);const result=await startSession(body.phone,{customName:body.customName});return send(req,res,200,{ok:true,phone:result.phone,pairingCode:result.pairingCode,status:result.record?.status})
      }
      const match=url.pathname.match(/^\/pairing\/status\/(\d+)$/)
      if(req.method==='GET'&&match)return send(req,res,200,{ok:true,session:getSessionStatus(match[1])})
      if(req.method==='GET'&&url.pathname==='/sessions')return send(req,res,200,{ok:true,sessions:listRuntimeSessions()})
      if(req.method==='POST'&&url.pathname==='/broadcast'){
        const body=await readJson(req);const text=String(body.text||'').trim();if(!text)return send(req,res,400,{ok:false,error:'Pesan broadcast kosong'});const result=await broadcastToAllGroups(text);return send(req,res,200,{ok:true,...result})
      }
      return send(req,res,404,{ok:false,error:'Endpoint tidak ditemukan'})
    }catch(error){if(!res.headersSent)send(req,res,error?.status||500,{ok:false,error:String(error?.message||error).slice(0,500)})}
  })
  server.requestTimeout=15_000;server.headersTimeout=10_000;server.keepAliveTimeout=5_000
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(config.apiPort,config.apiHost,()=>{server.off('error',reject);resolve()})})
  console.log(`[DASHBOARD API] aktif di ${config.apiHost}:${config.apiPort}`)
  // Server lokal di atas cuma HTTP plain (gak ada domain/SSL sendiri di VPS ini).
  // Dashboard di Vercel itu HTTPS — browser bakal block fetch ke HTTP (mixed content).
  // Quick tunnel bikin URL HTTPS gratis yang proxy balik ke port lokal ini, tanpa
  // butuh domain atau akses shell manual. Non-blocking: kalau gagal/timeout, dashboard
  // API tetap jalan normal di HTTP biasa buat akses dari jaringan yang gak strict HTTPS.
  startQuickTunnel(config.apiPort).catch(err => console.error('[DASHBOARD API] quick tunnel error:', err?.message || err))
  setInterval(()=>{const cutoff=Date.now()-WINDOW_MS;for(const[ip,rows]of requestsByIp){const next=rows.filter(t=>t>cutoff);if(next.length)requestsByIp.set(ip,next);else requestsByIp.delete(ip)}for(const[ip,until]of blacklist)if(until<=Date.now())blacklist.delete(ip)},60_000).unref?.()
  return server
}
export default startHttpApiServer
