//---------------------[ PLUGIN: RPG / HEAL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms))
const plugin:PluginDef={command:'heal',aliases:['recover'],description:'𝗺𝗲𝗺𝘂𝗹𝗶𝗵𝗸𝗮𝗻 𝗛𝗣 𝗱𝗲𝗻𝗴𝗮𝗻 𝗮𝗻𝗶𝗺𝗮𝘀𝗶 𝗱𝗮𝗻 𝗯𝗶𝗮𝘆𝗮 𝗴𝗼𝗹𝗱',emoji:'🩹',category:'rpg',requiresRpgEnabled:true,cooldown:3000,
async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender);const user=await ctx.getUser(jid);const hp=Number(user.hp||0),max=Math.max(1,Number(user.maxHp||100));if(hp>=max)return ctx.reply(ctx.sock,ctx.jid,'> ❤️ ʜᴘ ᴋᴀᴍᴜ ꜱᴜᴅᴀʜ ᴘᴇɴᴜʜ.',ctx.msg);const missing=max-hp,cost=Math.max(10,Math.ceil(missing*1.5));if((user.gold||0)<cost)return ctx.reply(ctx.sock,ctx.jid,`> ⬣ ʙᴜᴛᴜʜ *${cost} ɢᴏʟᴅ* ᴜɴᴛᴜᴋ ᴍᴇᴍᴜʟɪʜᴋᴀɴ ${missing} ʜᴘ.`,ctx.msg);const sent=await ctx.sock.sendMessage(ctx.jid,{text:'🩹 ᴍᴇᴍᴜʟᴀɪ ᴘʀᴏꜱᴇꜱ ᴘᴇɴʏᴇᴍʙᴜʜᴀɴ...'},{quoted:ctx.msg});await sleep(900);await ctx.sock.sendMessage(ctx.jid,{text:'💊 ᴍᴇʀᴀᴄɪᴋ ᴏʙᴀᴛ ᴅᴀɴ ᴍᴇɴꜱᴛᴀʙɪʟᴋᴀɴ ᴋᴏɴᴅɪꜱɪ...',edit:sent.key});await sleep(900);await ctx.addGold(jid,-cost);await ctx.updateUser(jid,{hp:max});await ctx.sock.sendMessage(ctx.jid,{text:`✅ ʜᴘ ᴘᴜʟɪʜ *${hp} → ${max}/${max}*\nʙɪᴀʏᴀ: *${cost} ɢᴏʟᴅ*`,edit:sent.key})}}
export default plugin
