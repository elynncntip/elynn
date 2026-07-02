//---------------------[ PLUGIN: OWNER / CREATECASE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'fs'
import { resolve, dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { randomUUID } from 'crypto'
import { loadAndWatchPluginFile, pluginRegistry } from '../../src/elynnplug.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const PLUGINS = join(ROOT, 'plugins')
const pending: Map<string, { command:string, category:string, code:string, expires:number }> = globalThis.__createCasePending || new Map()
globalThis.__createCasePending = pending
const BLOCKED_SOURCE = [
  /\bchild_process\b/i, /\bprocess\.(exit|kill)\b/i, /\bprocess\.env\b/i,
  /\beval\s*\(/i, /new\s+Function\b/i, /\bworker_threads\b/i, /\bnode:vm\b/i,
  /(?:from\s*['"](?:node:)?(?:fs|path|module)['"]|require\s*\(\s*['"](?:node:)?(?:fs|path|module)['"])/i,
  /\.\.\/\.\.\/\.\.\//, /database\/data/i
]

function cleanJson(raw:string) {
  const text=String(raw||'').trim()
  const fenced=text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] || text
  const start=fenced.indexOf('{'), end=fenced.lastIndexOf('}')
  if(start<0||end<start) throw new Error('AI tidak mengembalikan JSON valid')
  return JSON.parse(fenced.slice(start,end+1))
}
function cleanName(value:string){return String(value||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,32)}
function cleanCategory(value:string){const x=cleanName(value);return ['main','rpg','group','tools','fun','game','search','stalk','download','downloader','owner','ai'].includes(x)?(x==='download'?'downloader':x):'tools'}
function commandTaken(name:string){return pluginRegistry.has(name)||[...pluginRegistry.values()].some((x:any)=>x.command===name||(x.aliases||[]).includes(name))}

function sanitizeAliases(value:any, command:string){
  const source=Array.isArray(value)?value:[]
  const aliases:string[]=[]
  for(const item of source){
    const alias=cleanName(String(item||''))
    if(!alias||alias===command||aliases.includes(alias)||commandTaken(alias))continue
    aliases.push(alias)
    if(aliases.length>=2)break
  }
  return aliases
}
function rewritePluginIdentity(code:string, command:string, aliases:string[]){
  let output=String(code||'')
  if(/command\s*:\s*['"][^'"]+['"]/.test(output)) output=output.replace(/command\s*:\s*['"][^'"]+['"]/,`command: '${command}'`)
  else throw new Error('kode AI tidak memiliki property command')
  if(/aliases\s*:\s*\[[\s\S]*?\]/.test(output)) output=output.replace(/aliases\s*:\s*\[[\s\S]*?\]/,`aliases: ${JSON.stringify(aliases)}`)
  else output=output.replace(/command\s*:\s*['"][^'"]+['"]\s*,/,match=>`${match}
  aliases: ${JSON.stringify(aliases)},`)
  return output
}
function validateCode(code:string, command:string){
  if(Buffer.byteLength(code)>120*1024) throw new Error('kode AI melebihi 120 KB')
  if(!/export\s+default\s+/i.test(code)) throw new Error('kode tidak memiliki default export PluginDef')
  if(!/\brun\s*\(/i.test(code)&&!/run\s*:/i.test(code)) throw new Error('kode tidak memiliki run()')
  if(!code.includes(command)) throw new Error('nama command final tidak ditemukan dalam kode')
  for(const pattern of BLOCKED_SOURCE) if(pattern.test(code)) throw new Error(`kode ditolak oleh validasi keamanan: ${pattern}`)
}
async function getInput(ctx:PluginCtx){
  const value=ctx.text.trim()
  if(!value) throw new Error(`format: ${ctx.prefix}createcase <kode atau URL endpoint>`)
  if(/^https?:\/\//i.test(value)){
    const response=await ctx.axios.get(value,{timeout:15000,maxContentLength:150*1024,responseType:'text',transformResponse:[(x:any)=>x]})
    const body=typeof response.data==='string'?response.data:JSON.stringify(response.data)
    return `Endpoint: ${value}\nResponse contoh:\n${body.slice(0,120000)}`
  }
  return value.slice(0,120000)
}
async function askConversion(ctx:PluginCtx,input:string,forbidden:string[]=[]){
  const prompt=`Kamu mengubah kode/response API menjadi plugin TypeScript untuk WhatsApp bot Bugbylyn.\n\nKontrak PluginDef: command:string, aliases?:string[], description:string, emoji:string, category:string, isOwner?/isGroup?/isPrivate?/isAdmin?/isBotAdmin?/cooldown?/hidden?, async run(ctx). Context penting: ctx.sock, ctx.jid, ctx.sender, ctx.msg, ctx.text, ctx.args, ctx.prefix, ctx.reply(sock,jid,text,msg), ctx.axios, ctx.normalizeLid(), ctx.getTargetJid(). File berada tepat di plugins/<category>/<command>.ts sehingga import tipe adalah ../../src/pluginTypes.ts. Satu file satu command, tanpa helper eksternal baru. JID harus dinormalisasi. Jangan gunakan eval, child_process, process.exit, atau tulis database/session. Command terlarang/bentrok: ${forbidden.join(', ')||'tidak ada'}.\n\nBalas HANYA JSON valid: {"command":"namaunik","aliases":["alias"],"category":"tools","description":"...","code":"seluruh kode TypeScript"}. Nama command harus relevan dan unik.\n\nINPUT:\n${input}`
  return cleanJson(await ctx.askGPT(prompt))
}

const plugin:PluginDef={command:'createcase',aliases:['aicase'],description:'𝗺𝗲𝗻𝗴𝘂𝗯𝗮𝗵 𝗸𝗼𝗱𝗲 𝗮𝘁𝗮𝘂 𝗲𝗻𝗱𝗽𝗼𝗶𝗻𝘁 𝗺𝗲𝗻𝗷𝗮𝗱𝗶 𝗽𝗹𝘂𝗴𝗶𝗻 𝗹𝗲𝘄𝗮𝘁 𝗔𝗜',emoji:'🧠',category:'owner',isOwner:true,
async run(ctx:PluginCtx){
  const action=String(ctx.args[0]||'').toLowerCase()
  if(action==='cancel'){const id=String(ctx.args[1]||'');pending.delete(id);return ctx.reply(ctx.sock,ctx.jid,'> ✅ ᴘᴇᴍʙᴜᴀᴛᴀɴ ᴘʟᴜɢɪɴ ᴅɪʙᴀᴛᴀʟᴋᴀɴ.',ctx.msg)}
  if(action==='confirm'){
    const id=String(ctx.args[1]||''),item=pending.get(id)
    if(!item||item.expires<Date.now())return ctx.reply(ctx.sock,ctx.jid,'> ⬣ ᴋᴏɴꜰɪʀᴍᴀꜱɪ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴀᴛᴀᴜ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ.',ctx.msg)
    pending.delete(id)
    const dir=join(PLUGINS,item.category),file=join(dir,`${item.command}.ts`)
    if(!file.startsWith(PLUGINS+'/')||existsSync(file)||commandTaken(item.command))return ctx.reply(ctx.sock,ctx.jid,'> ⬣ ɴᴀᴍᴀ/ᴘᴀᴛʜ ᴘʟᴜɢɪɴ ꜱᴜᴅᴀʜ ᴅɪᴘᴀᴋᴀɪ.',ctx.msg)
    mkdirSync(dir,{recursive:true})
    try{writeFileSync(file,item.code.trim()+'\n','utf8');const loaded=await loadAndWatchPluginFile(file);if(!loaded.ok){try{unlinkSync(file)}catch{};return ctx.reply(ctx.sock,ctx.jid,`> ❌ ᴘʟᴜɢɪɴ ᴅɪʙᴀᴛᴀʟᴋᴀɴ: \`${loaded.error||'ɢᴀɢᴀʟ ʟᴏᴀᴅ'}\``,ctx.msg)}return ctx.reply(ctx.sock,ctx.jid,`> ✅ ᴘʟᴜɢɪɴ \`${item.category}/${item.command}.ts\` ᴅɪᴛᴀᴍʙᴀʜᴋᴀɴ ᴅᴀɴ ʟᴀɴɢꜱᴜɴɢ ᴀᴋᴛɪꜰ.`,ctx.msg)}catch(error:any){try{unlinkSync(file)}catch{};return ctx.reply(ctx.sock,ctx.jid,`> ❌ ɢᴀɢᴀʟ ᴍᴇɴᴜʟɪꜱ ᴘʟᴜɢɪɴ: \`${error?.message||error}\``,ctx.msg)}
  }
  await ctx.reactLoading?.()
  try{
    const input=await getInput(ctx),forbidden=[...new Set([...pluginRegistry.values()].map((x:any)=>x.command))]
    let result:any=null
    for(let i=0;i<3;i++){
      const candidate=await askConversion(ctx,input,forbidden)
      const command=cleanName(candidate.command)
      if(command&&!commandTaken(command)){result=candidate;result.command=command;break}
      if(command&&!forbidden.includes(command))forbidden.push(command)
    }
    if(!result){
      const base='generatedcase';let n=2,name=base
      while(commandTaken(name))name=`${base}v${n++}`
      result=await askConversion(ctx,input,forbidden)
      result.command=name
    }
    const command=cleanName(result.command),category=cleanCategory(result.category)
    if(!command||commandTaken(command))throw new Error('AI tidak menghasilkan nama command unik')
    const aliases=sanitizeAliases(result.aliases,command)
    const code=rewritePluginIdentity(String(result.code||''),command,aliases)
    validateCode(code,command)
    const id=randomUUID().replace(/-/g,'').slice(0,10);pending.set(id,{command,category,code,expires:Date.now()+10*60_000})
    const preview=code.length>2600?code.slice(0,2600)+'\n// ... preview dipotong':code
    await ctx.reply(ctx.sock,ctx.jid,`*🧠 ʜᴀꜱɪʟ ᴄʀᴇᴀᴛᴇᴄᴀꜱᴇ*\nᴄᴏᴍᴍᴀɴᴅ: \`${ctx.prefix}${command}\`\nꜰɪʟᴇ: \`plugins/${category}/${command}.ts\`\n\n\`\`\`typescript\n${preview}\n\`\`\``,ctx.msg)
    const btn=new Button(ctx.sock);btn.setTitle('⚠️ 𝗞𝗢𝗡𝗙𝗜𝗥𝗠𝗔𝗦𝗜 𝗣𝗟𝗨𝗚𝗜𝗡 𝗔𝗜').setBody(`ᴛᴀᴍʙᴀʜᴋᴀɴ \`${ctx.prefix}${command}\` ᴋᴇ ᴋᴀᴛᴇɢᴏʀɪ *${category}*?\n> ᴋᴏᴅᴇ ᴀɪ ꜱᴜᴅᴀʜ ʟᴏʟᴏꜱ ᴠᴀʟɪᴅᴀꜱɪ ᴅᴀꜱᴀʀ, ᴛᴇᴛᴀᴘɪ ᴛᴇᴛᴀᴘ ᴍᴇʀᴜᴘᴀᴋᴀɴ ᴋᴏᴅᴇ ʏᴀɴɢ ᴀᴋᴀɴ ᴅɪᴇᴋꜱᴇᴋᴜꜱɪ.`).setFooter('ʙᴇʀʟᴀᴋᴜ 10 ᴍᴇɴɪᴛ').addReply('✅ 𝗧𝗮𝗺𝗯𝗮𝗵𝗸𝗮𝗻',`${ctx.prefix}createcase confirm ${id}`).addReply('❌ 𝗕𝗮𝘁𝗮𝗹',`${ctx.prefix}createcase cancel ${id}`);await btn.send(ctx.jid,{quoted:ctx.msg})
  }catch(error:any){await ctx.reply(ctx.sock,ctx.jid,`> ❌ ᴄʀᴇᴀᴛᴇᴄᴀꜱᴇ ɢᴀɢᴀʟ: \`${error?.message||error}\``,ctx.msg)}finally{await ctx.reactDone?.()}
}}
export default plugin
