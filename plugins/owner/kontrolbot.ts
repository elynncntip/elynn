//---------------------[ PLUGIN: OWNER / KONTROLBOT ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import fs from 'node:fs'
import { Button } from '../../lib/rich.js'
import { pluginRegistry, loadAllPlugins } from '../../src/elynnplug.js'
import { isAutoreadEnabled,setAutoreadEnabled,isAutoTypingEnabled,setAutoTypingEnabled,isAntiSpamEnabled,setAntiSpamEnabled } from '../../database/systemSettings.js'
import { getBotMode,setBotMode } from '../../database/botmode.js'
import { isRpgEnabled,setRpgEnabled } from '../../database/rpgSettings.js'
import { isAutoAiGlobalEnabled,setAutoAiGlobalEnabled } from '../../database/autoai.js'
import { clearCommandQueues,getRuntimeStats,getActiveSockets,broadcastToAllGroups } from '../../lib/runtimeControl.js'
import { setPendingInput } from '../../lib/interactiveInput.js'

function fmtBytes(n:number){const units=['B','KB','MB','GB'];let i=0,v=n||0;while(v>=1024&&i<units.length-1){v/=1024;i++}return `${v.toFixed(i?1:0)} ${units[i]}`}
function fmtTime(s:number){const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return `${d}h ${h}j ${m}m`}
function packageVersion(){try{const installed=JSON.parse(fs.readFileSync('node_modules/elynn-baileys/package.json','utf8'));if(installed.version)return installed.version}catch{}try{const p=JSON.parse(fs.readFileSync('package.json','utf8'));return p.dependencies?.['elynn-baileys']||'tidak diketahui'}catch{return 'tidak diketahui'}}
function uniquePlugins(){return new Set([...pluginRegistry.values()].map((x:any)=>x.filePath)).size}
function button(ctx:PluginCtx,body:string){const b=new Button(ctx.sock);b.setTitle('MASTER BOT CONTROL');b.setBody(body);b.setFooter('Semua perubahan diterapkan langsung.');return b}
async function panel(ctx:PluginCtx){
  const s=getRuntimeStats(),m=s.memory
  const body=[`*${ctx.config.botName}*`,`Mode: ${getBotMode()}`,`Uptime: ${fmtTime(s.uptimeSeconds)}`,`Command: ${pluginRegistry.size} · Plugin: ${uniquePlugins()}`,`RAM: ${fmtBytes(m.rss)} · CPU: ${s.cpuPercent.toFixed(1)}%`,`Socket aktif: ${s.activeConnections}/${s.totalSockets}`].join('\n')
  const b=button(ctx,body);b.addSelection('Pilih kontrol')
  b.makeSection('STATUS & INFO').makeRow('STATUS','Ping & Runtime','Latency, versi, resource',`${ctx.prefix}kontrolbot status`)
  b.makeSection('TOGGLE ON/OFF').makeRow('TOGGLE',`Autoread: ${isAutoreadEnabled()?'ON':'OFF'}`,'Toggle read receipt',`${ctx.prefix}kontrolbot toggle autoread`).makeRow('TOGGLE',`AutoTyping: ${isAutoTypingEnabled()?'ON':'OFF'}`,'Toggle composing presence',`${ctx.prefix}kontrolbot toggle autotyping`).makeRow('TOGGLE',`Anti-spam: ${isAntiSpamEnabled()?'ON':'OFF'}`,'Toggle cooldown command',`${ctx.prefix}kontrolbot toggle antispam`).makeRow('TOGGLE',`Mode: ${getBotMode()}`,'Public / private owner',`${ctx.prefix}kontrolbot toggle mode`).makeRow('TOGGLE',`RPG: ${isRpgEnabled()?'ON':'OFF'}`,'Global RPG gate',`${ctx.prefix}kontrolbot toggle rpg`).makeRow('TOGGLE',`AutoAI: ${isAutoAiGlobalEnabled()?'ON':'OFF'}`,'Global AutoAI gate',`${ctx.prefix}kontrolbot toggle autoai`)
  b.makeSection('AKSI').makeRow('SYSTEM','Restart Bot','Memerlukan konfirmasi',`${ctx.prefix}kontrolbot restart`).makeRow('PLUGIN','Reload Plugin','Reload seluruh registry',`${ctx.prefix}kontrolbot reload`).makeRow('QUEUE','Clear Queue','Kosongkan queue command',`${ctx.prefix}kontrolbot clearqueue`).makeRow('BROADCAST','Broadcast Semua Grup','Minta input pesan',`${ctx.prefix}kontrolbot broadcast`)
  await b.send(ctx.jid,{quoted:ctx.msg})
}
const plugin:PluginDef={command:'kontrolbot',aliases:['controlbot'],description:'Panel master kontrol bot',emoji:'🎛️',category:'owner',isOwner:true,
async run(ctx:PluginCtx){
  const action=String(ctx.args[0]||'').toLowerCase(),key=String(ctx.args[1]||'').toLowerCase()
  if(!action)return panel(ctx)
  if(action==='status'){const start=process.hrtime.bigint();await new Promise(resolve=>setTimeout(resolve,0));const latency=Number(process.hrtime.bigint()-start)/1e6;const s=getRuntimeStats(),m=s.memory;return ctx.reply(ctx.sock,ctx.jid,[`*BOT HEALTH*`,`Ping handler: ${latency.toFixed(2)} ms`,`Uptime: ${fmtTime(s.uptimeSeconds)}`,`Node: ${s.nodeVersion}`,`elynn-baileys: ${packageVersion()}`,`RAM RSS: ${fmtBytes(m.rss)}`,`Heap: ${fmtBytes(m.heapUsed)} / ${fmtBytes(m.heapTotal)}`,`CPU: ${s.cpuPercent.toFixed(1)}%`,`Command registry: ${pluginRegistry.size}`,`Plugin aktif: ${uniquePlugins()}`,`Koneksi aktif: ${getActiveSockets().filter((x:any)=>x.connected).length}`].join('\n'),ctx.msg)}
  if(action==='toggle'){
    let label='',value:any
    if(key==='autoread'){value=setAutoreadEnabled(!isAutoreadEnabled());label='Autoread'}
    else if(key==='autotyping'){value=setAutoTypingEnabled(!isAutoTypingEnabled());label='AutoTyping'}
    else if(key==='antispam'){value=setAntiSpamEnabled(!isAntiSpamEnabled());label='Anti-spam'}
    else if(key==='mode'){value=setBotMode(getBotMode()==='public'?'self':'public');label='Mode bot';return ctx.reply(ctx.sock,ctx.jid,`> ✅ ${label}: *${value}*.`,ctx.msg)}
    else if(key==='rpg'){value=setRpgEnabled(!isRpgEnabled(),ctx.sender);label='RPG global'}
    else if(key==='autoai'){value=setAutoAiGlobalEnabled(!isAutoAiGlobalEnabled());label='AutoAI global'}
    else throw new Error('Toggle tidak dikenal')
    return ctx.reply(ctx.sock,ctx.jid,`> ✅ ${label}: *${value?'ON':'OFF'}*.`,ctx.msg)
  }
  if(action==='reload'){await loadAllPlugins();return ctx.reply(ctx.sock,ctx.jid,`> ✅ Plugin direload. Registry sekarang ${pluginRegistry.size} command.`,ctx.msg)}
  if(action==='clearqueue'){const total=clearCommandQueues();return ctx.reply(ctx.sock,ctx.jid,`> ✅ ${total} queue chat dibersihkan.`,ctx.msg)}
  if(action==='restart'){const b=button(ctx,'Restart akan menghentikan proses. PM2/Pterodactyl harus dikonfigurasi untuk menyalakannya kembali.');b.addReply('Ya, restart',`${ctx.prefix}kontrolbot restartconfirm`);b.addReply('Batal',`${ctx.prefix}kontrolbot`);return b.send(ctx.jid,{quoted:ctx.msg})}
  if(action==='restartconfirm'){await ctx.reply(ctx.sock,ctx.jid,'> ✅ Restart diproses.',ctx.msg);const restartTimer:any=setTimeout(()=>process.exit(0),500);restartTimer.unref?.();return}
  if(action==='broadcast'){setPendingInput({sender:ctx.sender,jid:ctx.jid,label:'broadcast-all-groups',handler:async next=>{const text=String(next.body||'').trim();if(!text)throw new Error('Pesan tidak boleh kosong');const result=await broadcastToAllGroups(text);await next.reply(next.sock,next.jid,`> ✅ Broadcast selesai: ${result.sent} terkirim, ${result.failed} gagal${result.socketFailures?`, ${result.socketFailures} socket gagal dibaca`:''}.`,next.msg)}});return ctx.reply(ctx.sock,ctx.jid,'Ketik pesan broadcast yang akan dikirim ke semua grup:',ctx.msg)}
  return panel(ctx)
}}
export default plugin
