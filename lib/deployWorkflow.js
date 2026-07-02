//---------------------[ LIB: DEPLOY WORKFLOW ] -----------------------\\

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { downloadContentFromMessage } from 'elynn-baileys'
const staged=globalThis.__elynnDeployStaged||new Map();globalThis.__elynnDeployStaged=staged
const locks=globalThis.__elynnDeployLocks||new Set();globalThis.__elynnDeployLocks=locks
function lockKey(userJid){return String(userJid||'').trim().toLowerCase().replace(/:\d+(?=@)/,'')}
export function acquireDeployLock(userJid){const key=lockKey(userJid);if(!key)throw new Error('JID pengguna tidak valid');if(locks.has(key))throw new Error('Proses deploy pengguna ini masih berjalan');locks.add(key);return key}
export function releaseDeployLock(userJid){locks.delete(lockKey(userJid))}
function projectLockKey(provider,projectName){return `project:${String(provider||'').toLowerCase()}:${String(projectName||'').toLowerCase()}`}
export function acquireProjectLock(provider,projectName){const key=projectLockKey(provider,projectName);if(locks.has(key))throw new Error('Nama project sedang diproses oleh deployment lain');locks.add(key);return key}
export function releaseProjectLock(providerOrKey,projectName=''){locks.delete(projectName?projectLockKey(providerOrKey,projectName):String(providerOrKey||''))}
function cleanExpired(){const now=Date.now();for(const[k,v]of staged)if(v.expiresAt<now){try{fs.rmSync(v.root,{recursive:true,force:true})}catch{}staged.delete(k)}}
setInterval(cleanExpired,60_000).unref?.()
function quotedDocument(ctx){const q=ctx.quoted||ctx.quotedMessageInfo?.message||null;return q?.documentMessage||null}
async function download(node){const stream=await downloadContentFromMessage(node,'document');const chunks=[];let total=0;for await(const c of stream){const b=Buffer.from(c);total+=b.length;if(total>25*1024*1024)throw new Error('File maksimum 25 MB');chunks.push(b)}return Buffer.concat(chunks)}
function auditExtractedTree(root){
  const rootReal=fs.realpathSync(root);let files=0,total=0
  const visit=dir=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);const stat=fs.lstatSync(full);if(stat.isSymbolicLink())throw new Error('ZIP tidak boleh mengandung symbolic link');const real=fs.realpathSync(full);if(real!==rootReal&&!real.startsWith(`${rootReal}${path.sep}`))throw new Error('ZIP mengandung path di luar folder deploy');if(stat.isDirectory())visit(full);else if(stat.isFile()){files++;total+=stat.size;if(files>5000)throw new Error('Isi ZIP maksimum 5.000 file');if(total>100*1024*1024)throw new Error('Isi ZIP setelah diekstrak maksimum 100 MB')}}}
  visit(root);return {files,total}
}
export async function stageDeployFile(ctx){
  const doc=quotedDocument(ctx);if(!doc)throw new Error('Reply file ZIP atau HTML ke command ini')
  const filename=String(doc.fileName||'site.zip');const ext=path.extname(filename).toLowerCase();const mime=String(doc.mimetype||'').toLowerCase()
  if(!['.zip','.html','.htm'].includes(ext)&&!mime.includes('zip')&&!mime.includes('html'))throw new Error('Format harus ZIP atau HTML')
  const buffer=await download(doc),root=fs.mkdtempSync(path.join(os.tmpdir(),'elynn-stage-')),siteDir=path.join(root,'site');fs.mkdirSync(siteDir)
  if(ext==='.html'||ext==='.htm'||mime.includes('html'))fs.writeFileSync(path.join(siteDir,'index.html'),buffer)
  else{
    const { default: AdmZip } = await import('adm-zip')
    const zip = new AdmZip(buffer)
    const zipEntries = zip.getEntries()
    if(!zipEntries.length)throw new Error('ZIP kosong')
    let expandedSize=0
    for(const entry of zipEntries){const normalized=String(entry.entryName||'').replace(/\\/g,'/');expandedSize+=Number(entry.header?.size||0);if(normalized.startsWith('/')||normalized.split('/').includes('..'))throw new Error('ZIP mengandung path tidak aman');if(expandedSize>100*1024*1024)throw new Error('Isi ZIP setelah diekstrak maksimum 100 MB')}
    zip.extractAllTo(siteDir,true)
    auditExtractedTree(siteDir)
    const entries=fs.readdirSync(siteDir,{withFileTypes:true});if(entries.length===1&&entries[0].isDirectory()){const nested=path.join(siteDir,entries[0].name);for(const item of fs.readdirSync(nested))fs.renameSync(path.join(nested,item),path.join(siteDir,item));fs.rmSync(nested,{recursive:true,force:true})}
  }
  auditExtractedTree(siteDir)
  if(!fs.existsSync(path.join(siteDir,'index.html')))throw new Error('Website harus memiliki index.html di root ZIP')
  const token=crypto.randomBytes(8).toString('hex');staged.set(token,{root,siteDir,userJid:ctx.sender,expiresAt:Date.now()+10*60_000});return token
}
export function getStaged(token,userJid){cleanExpired();const item=staged.get(String(token));if(!item||item.userJid!==userJid)throw new Error('Sesi deploy kedaluwarsa atau bukan milik pengguna ini');return item}
export function consumeStaged(token,userJid){const item=getStaged(token,userJid);staged.delete(String(token));return item}
export function discardStaged(item){if(item?.root)fs.rmSync(item.root,{recursive:true,force:true})}
export default {stageDeployFile,getStaged,consumeStaged,discardStaged,acquireDeployLock,releaseDeployLock,acquireProjectLock,releaseProjectLock}
