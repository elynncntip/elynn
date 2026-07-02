//---------------------[ PLUGIN: OWNER / BANFITUR ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { banFeature } from '../../database/featureBan.js'

const BUILTIN = ['menu','allmenu','mainmenu','rpgmenu','groupmenu','aimenu','downloadermenu','searchmenu','stalkmenu','nsfwmenu','makermenu','cecanmenu','ephotomenu','stickermenu','canvasmenu','toolsmenu','utilitasmenu','panelmenu','ownermenu','profile','hunt','work','daily','buy','inventory','use','dungeon','leaderboard','antilink','kick','add','promote','demote','tagall','hidetag','poll']
const PROTECTED = new Set(['banfitur','listban','delban','help','rpgsetting','autoread'])

async function access(ctx: PluginCtx) {
  if (!ctx.isGroup(ctx.jid)) return { ok: ctx.isOwnerMsg, admin: ctx.isOwnerMsg }
  const info = await ctx.getGroupAdminInfo()
  return { ok: !!(ctx.isOwnerMsg || info?.isSenderAdmin), admin: !!info?.isSenderAdmin }
}

const plugin: PluginDef = {
  command: 'banfitur', aliases: ['blockfeature'], description: '𝗺𝗲𝗺𝗯𝗹𝗼𝗸𝗶𝗿 𝗰𝗼𝗺𝗺𝗮𝗻𝗱 𝗴𝗹𝗼𝗯𝗮𝗹 𝗮𝘁𝗮𝘂 𝗽𝗲𝗿 𝗴𝗿𝘂𝗽',
  emoji: '⛔', category: 'owner', ignoreFeatureBan: true,
  async run(ctx: PluginCtx) {
    const role = await access(ctx)
    if (!role.ok) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋʜᴜꜱᴜꜱ ᴏᴡɴᴇʀ ᴀᴛᴀᴜ ᴀᴅᴍɪɴ ɢʀᴜᴘ.', ctx.msg)
    const action = String(ctx.args[0] || '').toLowerCase()
    if (action === 'apply') {
      const requestedScope = String(ctx.args[1] || 'group').toLowerCase()
      const command = String(ctx.args[2] || '').replace(/^[.!/#]/,'').toLowerCase()
      if (!command || PROTECTED.has(command)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴄᴏᴍᴍᴀɴᴅ ᴋᴏꜱᴏɴɢ ᴀᴛᴀᴜ ᴅɪʟɪɴᴅᴜɴɢɪ ᴅᴀʀɪ ʙᴀɴ.', ctx.msg)
      if (requestedScope === 'global' && !ctx.isOwnerMsg) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʙᴀɴ ɢʟᴏʙᴀʟ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ.', ctx.msg)
      const scope = requestedScope === 'global' ? 'global' : ctx.jid
      if (scope !== 'global' && !ctx.isGroup(ctx.jid)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʙᴀɴ ᴘᴇʀ-ɢʀᴜᴘ ʜᴀʀᴜꜱ ᴅɪᴊᴀʟᴀɴᴋᴀɴ ᴅɪ ɢʀᴜᴘ.', ctx.msg)
      banFeature(command, scope, await ctx.normalizeLid(ctx.sender), ctx.args.slice(3).join(' '))
      return ctx.reply(ctx.sock, ctx.jid, `> ⛔ \`${ctx.prefix}${command}\` ᴅɪʙʟᴏᴋɪʀ ${scope === 'global' ? 'ꜱᴇᴄᴀʀᴀ ɢʟᴏʙᴀʟ' : 'ᴅɪ ɢʀᴜᴘ ɪɴɪ'}.`, ctx.msg)
    }

    let scopeMode = action === 'global' ? 'global' : 'group'
    if (scopeMode === 'global' && !ctx.isOwnerMsg) scopeMode = 'group'
    if (scopeMode === 'group' && !ctx.isGroup(ctx.jid)) scopeMode = 'global'
    const page = Math.max(1, Number.parseInt(ctx.args[1] || (action && !['global','group'].includes(action) ? action : '1'), 10) || 1)
    const registered = typeof ctx.getRegisteredCommands === 'function' ? ctx.getRegisteredCommands() : []
    const unique = new Map<string, any>()
    for (const row of registered) if (!row.hidden && !PROTECTED.has(row.command)) unique.set(row.command, row)
    for (const command of BUILTIN) if (!PROTECTED.has(command) && !unique.has(command)) unique.set(command, { command, category:'built-in', description:'' })
    const rows = [...unique.values()].sort((a,b) => String(a.category).localeCompare(String(b.category)) || a.command.localeCompare(b.command))
    const size = 20, total = Math.max(1, Math.ceil(rows.length / size)), current = Math.min(page,total)
    const btn = new Button(ctx.sock)
    btn.setTitle('⛔ 𝗕𝗔𝗡 𝗙𝗜𝗧𝗨𝗥').setBody(`ꜱᴄᴏᴘᴇ: *${scopeMode === 'global' ? 'ɢʟᴏʙᴀʟ' : 'ɢʀᴜᴘ ɪɴɪ'}*\nᴘɪʟɪʜ ᴄᴏᴍᴍᴀɴᴅ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙʟᴏᴋɪʀ. ʜᴀʟᴀᴍᴀɴ ${current}/${total}.`).setFooter(ctx.config.botName)
      .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗰𝗼𝗺𝗺𝗮𝗻𝗱').makeSection('𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗧𝗘𝗥𝗦𝗘𝗗𝗜𝗔', scopeMode.toUpperCase())
    for (const row of rows.slice((current-1)*size,current*size)) {
      btn.makeRow('', `${row.emoji || '•'} ${ctx.prefix}${row.command}`, `${row.category} · ${row.description || 'tanpa deskripsi'}`.slice(0,72), `${ctx.prefix}banfitur apply ${scopeMode} ${row.command}`)
    }
    if (ctx.isOwnerMsg) btn.addReply(scopeMode === 'global' ? '👥 𝗦𝗰𝗼𝗽𝗲 𝗚𝗿𝘂𝗽' : '🌐 𝗦𝗰𝗼𝗽𝗲 𝗚𝗹𝗼𝗯𝗮𝗹', `${ctx.prefix}banfitur ${scopeMode === 'global' ? 'group' : 'global'} 1`)
    if (current > 1) btn.addReply('⬅️', `${ctx.prefix}banfitur ${scopeMode} ${current-1}`)
    if (current < total) btn.addReply('➡️', `${ctx.prefix}banfitur ${scopeMode} ${current+1}`)
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}
export default plugin
