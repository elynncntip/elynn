//---------------------[ PLUGIN: GROUP / LISTMEMBER ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

function toSmallCaps(value: string): string {
  const source = 'abcdefghijklmnopqrstuvwxyz'
  const target = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'
  const map = new Map([...source].map((c, i) => [c, [...target][i]]))
  return [...String(value)].map(c => map.get(c.toLowerCase()) || c).join('')
}

const plugin: PluginDef = {
  command: 'listmember',
  aliases: ['memberlist'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗽𝗶𝗹𝗸𝗮𝗻 𝗱𝗮𝗳𝘁𝗮𝗿 𝗺𝗲𝗺𝗯𝗲𝗿 𝗴𝗿𝘂𝗽 𝗽𝗲𝗿 𝗵𝗮𝗹𝗮𝗺𝗮𝗻',
  emoji: '👥',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const meta = ctx.groupMetadata || await ctx.sock.groupMetadata(ctx.jid)
    const participants = meta.participants || []
    const pageSize = 10
    const totalPages = Math.max(1, Math.ceil(participants.length / pageSize))
    const requested = Number.parseInt(ctx.args[0] || '1', 10)
    const page = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), totalPages) : 1
    const slice = participants.slice((page - 1) * pageSize, page * pageSize)

    const rows = await Promise.all(slice.map(async (p: any, index: number) => {
      const raw = p.id || p.phoneNumber || p.pn || p.lid
      const normalized = await ctx.normalizeLid(raw)
      const user = await ctx.getUser(normalized)
      const role = p.admin === 'superadmin' ? 'owner' : p.admin ? 'admin' : 'member'
      return { normalized, line: `${(page - 1) * pageSize + index + 1}. @${normalized.split('@')[0]} · ${role} · Lv.${user.level || 1}` }
    }))

    const btn = new Button(ctx.sock)
    btn
      .setTitle('👥 𝗟𝗜𝗦𝗧 𝗠𝗘𝗠𝗕𝗘𝗥')
      .setBody(`*${meta.subject}*\n${rows.map(r => r.line).join('\n')}\n\n> ${toSmallCaps(`halaman ${page}/${totalPages} · total ${participants.length} member`)}`)
      .setFooter(ctx.config.botName)
      .setContextInfo({ mentionedJid: rows.map(r => r.normalized) })

    if (page > 1) btn.addReply('⬅️ 𝗦𝗲𝗯𝗲𝗹𝘂𝗺𝗻𝘆𝗮', `${ctx.prefix}listmember ${page - 1}`)
    btn.addReply('🔄 𝗥𝗲𝗳𝗿𝗲𝘀𝗵', `${ctx.prefix}listmember ${page}`)
    if (page < totalPages) btn.addReply('𝗕𝗲𝗿𝗶𝗸𝘂𝘁𝗻𝘆𝗮 ➡️', `${ctx.prefix}listmember ${page + 1}`)
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

export default plugin
