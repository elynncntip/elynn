//---------------------[ DATABASE: NGAJI ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from 'fs'
const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/ngaji.json`
const TMP_PATH = `${DB_PATH}.tmp`
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
const defaults = jid => ({ schemaVersion: 2, jid, streak: 0, bestStreak: 0, totalDays: 0, totalMinutes: 0, lastDay: '', lastAt: 0 })
function loadDB() { if (!existsSync(DB_PATH)) return {}; try { const x=JSON.parse(readFileSync(DB_PATH,'utf8')); return x&&typeof x==='object'&&!Array.isArray(x)?x:{} } catch { return {} } }
function saveDB(data) { writeFileSync(TMP_PATH, JSON.stringify(data, null, 2)); renameSync(TMP_PATH, DB_PATH) }
function migrate(jid, value={}) { const next={...defaults(jid),...(value&&typeof value==='object'?value:{}),jid,schemaVersion:2}; for(const key of ['streak','bestStreak','totalDays','totalMinutes','lastAt']){const n=Number(next[key]);next[key]=Number.isFinite(n)&&n>=0?n:0} return next }
export function dayKey(timestamp = Date.now()) { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(timestamp)); const v = Object.fromEntries(p.map(x => [x.type, x.value])); return `${v.year}-${v.month}-${v.day}` }
function previousDayKey() { return dayKey(Date.now() - 24 * 60 * 60 * 1000) }
export function getNgaji(jid) { const key=String(jid||'').trim(); if(!key)throw new Error('JID ngaji tidak valid'); const db=loadDB(),old=db[key],next=migrate(key,old); if(JSON.stringify(old)!==JSON.stringify(next)){db[key]=next;saveDB(db)} return next }
export function recordNgaji(jid, minutes) { const key=String(jid||'').trim(),db=loadDB(),nowDay=dayKey(),old=migrate(key,db[key]); if(old.lastDay===nowDay)return{ok:false,data:old}; const safeMinutes=Math.max(1,Math.min(240,Math.floor(Number(minutes)||1))),streak=old.lastDay===previousDayKey()?old.streak+1:1,data={...old,streak,bestStreak:Math.max(old.bestStreak,streak),totalDays:old.totalDays+1,totalMinutes:old.totalMinutes+safeMinutes,lastDay:nowDay,lastAt:Date.now()};db[key]=data;saveDB(db);return{ok:true,data} }
export function leaderboard(){const db=loadDB(),rows=[];let changed=false;for(const [jid,value] of Object.entries(db)){const next=migrate(jid,value);rows.push(next);if(JSON.stringify(next)!==JSON.stringify(value)){db[jid]=next;changed=true}}if(changed)saveDB(db);return rows.sort((a,b)=>b.totalDays-a.totalDays||b.bestStreak-a.bestStreak).slice(0,10)}
export default { getNgaji, recordNgaji, leaderboard, dayKey }
