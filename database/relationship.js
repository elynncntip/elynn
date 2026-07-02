//---------------------[ DATABASE: RELATIONSHIP ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'fs'
import { randomUUID } from 'crypto'
const DIR='./database/data', FILE=`${DIR}/relationship.json`, TMP=`${FILE}.tmp`
if(!existsSync(DIR))mkdirSync(DIR,{recursive:true})
function load(){
  if(!existsSync(FILE))return {proposals:{}}
  try{
    const x=JSON.parse(readFileSync(FILE,'utf8')),data={proposals:x.proposals||{}},now=Date.now(),retention=30*24*60*60*1000
    let changed=false
    for(const [id,p] of Object.entries(data.proposals)){
      if(p.status==='pending'&&Number(p.expiresAt||0)<=now){p.status='expired';p.respondedAt=now;changed=true}
      const ended=Number(p.respondedAt||0)
      if(p.status!=='pending'&&ended>0&&now-ended>retention){delete data.proposals[id];changed=true}
    }
    if(changed)save(data)
    return data
  }catch{return {proposals:{}}}
}
function save(x){writeFileSync(TMP,JSON.stringify(x,null,2));renameSync(TMP,FILE)}
export function createProposal(from,target,ttl=10*60_000){const data=load(),id=`R-${randomUUID().replace(/-/g,'').slice(0,8).toUpperCase()}`;data.proposals[id]={id,from,target,status:'pending',createdAt:Date.now(),expiresAt:Date.now()+ttl};save(data);return data.proposals[id]}
export function getProposal(id){return load().proposals[String(id||'').toUpperCase()]||null}
export function respondProposal(id,target,accept){const data=load(),p=data.proposals[String(id||'').toUpperCase()];if(!p||p.target!==target||p.status!=='pending')return {ok:false,reason:'invalid'};if(p.expiresAt<=Date.now()){p.status='expired';save(data);return {ok:false,reason:'expired'}}p.status=accept?'accepted':'declined';p.respondedAt=Date.now();save(data);return {ok:true,accepted:accept,proposal:p}}
export default {createProposal,getProposal,respondProposal}
