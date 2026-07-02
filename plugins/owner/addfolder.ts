//---------------------[ PLUGIN: OWNER / ADDFOLDER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { existsSync, mkdirSync } from 'fs'
import { resolve, relative, dirname } from 'path'
import { fileURLToPath } from 'url'
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
const BLOCKED=new Set(['node_modules','.git','session','sessions','auth','database','temp','tmp','backups'])
function safe(input:string){const clean=String(input||'').trim().replace(/\\/g,'/').replace(/^\.\//,'');const abs=resolve(ROOT,clean),rel=relative(ROOT,abs).replace(/\\/g,'/');if(!clean||abs===ROOT||!abs.startsWith(ROOT+'/')||rel.split('/').some(x=>BLOCKED.has(x)))return null;return{abs,rel}}
const plugin:PluginDef={command:'addfolder',aliases:['createfolder'],description:'𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗳𝗼𝗹𝗱𝗲𝗿 𝗯𝗮𝗿𝘂 𝗱𝗶 𝗽𝗿𝗼𝗷𝗲𝗰𝘁',emoji:'📁',category:'owner',isOwner:true,
async run(ctx:PluginCtx){const target=safe(ctx.text);if(!target)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}addfolder plugins/custom\``,ctx.msg);if(existsSync(target.abs))return ctx.reply(ctx.sock,ctx.jid,'> ⬣ ꜰᴏʟᴅᴇʀ/ᴘᴀᴛʜ ꜱᴜᴅᴀʜ ᴀᴅᴀ.',ctx.msg);mkdirSync(target.abs,{recursive:true});await ctx.reply(ctx.sock,ctx.jid,`> ✅ ꜰᴏʟᴅᴇʀ ᴅɪʙᴜᴀᴛ: \`${target.rel}\``,ctx.msg)}}
export default plugin
