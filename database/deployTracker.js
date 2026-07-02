//---------------------[ DATABASE: DEPLOY TRACKER ] -----------------------\\

import fs from 'node:fs'
import path from 'node:path'
const FILE = path.resolve('database/deploy-tracker.json')
function normalizeJid(value){const raw=String(value||'').trim().toLowerCase();const match=raw.match(/^([^:@]+)(?::\d+)?@(.+)$/);return match?`${match[1]}@${match[2]}`:raw}
function load(){ try { const d=JSON.parse(fs.readFileSync(FILE,'utf8')); return {projects:Array.isArray(d?.projects)?d.projects:[]} } catch { return {projects:[]} } }
function save(d){ fs.mkdirSync(path.dirname(FILE),{recursive:true}); const t=`${FILE}.tmp`; fs.writeFileSync(t,JSON.stringify(d,null,2)); fs.renameSync(t,FILE) }
export function listDeployments(){ return load().projects }
export function getDeployment(idOrName){ const q=String(idOrName||'').toLowerCase();const qJid=normalizeJid(idOrName); return load().projects.find(p=>String(p.id).toLowerCase()===q||String(p.projectName).toLowerCase()===q||normalizeJid(p.userJid)===qJid)||null }
export function getUserDeployment(userJid){ const normalized=normalizeJid(userJid);return load().projects.find(p=>normalizeJid(p.userJid)===normalized)||null }
export function saveDeployment(item){ const d=load();const userJid=normalizeJid(item.userJid); const i=d.projects.findIndex(p=>normalizeJid(p.userJid)===userJid); const next={...(i>=0?d.projects[i]:{}),...item,userJid,updatedAt:new Date().toISOString()}; if(!next.createdAt)next.createdAt=next.updatedAt; if(i>=0)d.projects[i]=next;else d.projects.push(next); save(d); return next }
export function deleteDeployment(idOrName){ const found=getDeployment(idOrName); if(!found)return null; const d=load(); d.projects=d.projects.filter(p=>p.id!==found.id); save(d); return found }
export default {listDeployments,getDeployment,getUserDeployment,saveDeployment,deleteDeployment}
