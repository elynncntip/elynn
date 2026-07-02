//---------------------[ PLUGIN: OWNER / DELBAN ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { listAllFeatureBans, unbanFeature } from '../../database/featureBan.js'

const plugin: PluginDef = {
  command: 'delban', aliases: ['unbanfitur'], description: '𝗺𝗲𝗺𝗯𝘂𝗸𝗮 𝗯𝗹𝗼𝗸𝗶𝗿 𝗰𝗼𝗺𝗺𝗮𝗻𝗱',
  emoji: '✅', category: 'owner', ignoreFeatureBan: true,
  async run(ctx: PluginCtx) {
    if (!ctx.isOwnerMsg && !ctx.isGroup(ctx.jid)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋʜᴜꜱᴜꜱ ᴏᴡɴᴇʀ ᴀᴛᴀᴜ ᴀᴅᴍɪɴ ɢʀᴜᴘ.', ctx.msg)
    if (ctx.isGroup(ctx.jid) && !ctx.isOwnerMsg) { const info=await ctx.getGroupAdminInfo(); if(!info?.isSenderAdmin) return ctx.reply(ctx.sock,ctx.jid,'> ⬣ ᴋʜᴜꜱᴜꜱ ᴀᴅᴍɪɴ ɢʀᴜᴘ.',ctx.msg) }
    const action=String(ctx.args[0]||'').toLowerCase()
    if(action==='apply'){
      const mode=String(ctx.args[1]||'group').toLowerCase(), command=String(ctx.args[2]||'').toLowerCase()
      if(mode==='global'&&!ctx.isOwnerMsg) return ctx.reply(ctx.sock,ctx.jid,'> ⬣ ᴜɴʙᴀɴ ɢʟᴏʙᴀʟ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ.',ctx.msg)
      const scope=mode==='global'?'global':ctx.jid
      const ok=unbanFeature(command,scope)
      return ctx.reply(ctx.sock,ctx.jid,ok?`> ✅ \`${ctx.prefix}${command}\` ꜱᴜᴅᴀʜ ᴅɪɪᴢɪɴᴋᴀɴ ᴋᴇᴍʙᴀʟɪ.`:'> ⬣ ᴇɴᴛʀɪ ʙᴀɴ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.',ctx.msg)
    }
    const data=listAllFeatureBans(ctx.isGroup(ctx.jid)?ctx.jid:'')
    const rows:any[]=[]
    if(ctx.isOwnerMsg) for(const x of data.global) rows.push({...x,mode:'global'})
    for(const x of data.group) rows.push({...x,mode:'group'})
    if(!rows.length) return ctx.reply(ctx.sock,ctx.jid,'> ✅ ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜰɪᴛᴜʀ ʏᴀɴɢ ᴅɪʙʟᴏᴋɪʀ ᴘᴀᴅᴀ ꜱᴄᴏᴘᴇ ʏᴀɴɢ ʙɪꜱᴀ ᴋᴀᴍᴜ ᴋᴇʟᴏʟᴀ.',ctx.msg)
    const btn=new Button(ctx.sock)
    btn.setTitle('✅ 𝗕𝗨𝗞𝗔 𝗕𝗔𝗡 𝗙𝗜𝗧𝗨𝗥').setBody('ᴘɪʟɪʜ ᴄᴏᴍᴍᴀɴᴅ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪɪᴢɪɴᴋᴀɴ ᴋᴇᴍʙᴀʟɪ.').setFooter(ctx.config.botName)
      .addSelection('𝗗𝗮𝗳𝘁𝗮𝗿 𝗯𝗮𝗻').makeSection('𝗙𝗜𝗧𝗨𝗥 𝗗𝗜𝗕𝗟𝗢𝗞𝗜𝗥','𝗣𝗜𝗟𝗜𝗛')
    for(const row of rows.slice(0,25)) btn.makeRow('',`${row.mode==='global'?'🌐':'👥'} ${ctx.prefix}${row.command}`,row.mode,`${ctx.prefix}delban apply ${row.mode} ${row.command}`)
    await btn.send(ctx.jid,{quoted:ctx.msg})
  }
}
export default plugin
