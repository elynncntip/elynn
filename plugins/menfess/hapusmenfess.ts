//---------------------[ PLUGIN: MENFESS / HAPUSMENFESS ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  deletePrivateMenfess,
  getPrivateMenfessById
} from '../../database/menfess.js'
import {
  baseDef,
  cleanText,
  errorText,
  isHelpRequest,
  normalizeId,
  normalizedSender,
  rejectIfCoolingDown,
  sendButton,
  sendTutorial,
  toBoldSans,
  toSmallCaps
} from './_shared.ts'

const plugin: PluginDef = baseDef({
  command: 'hapusmenfess',
  aliases: ['delfess'],
  description: toBoldSans('hapus menfess yang pernah kamu kirim'),
  emoji: '🗑️',
  isPrivate: true,
  cooldown: 2_000,

  async run(ctx) {
    const tutorial = () => sendTutorial(ctx, {
      title: 'TUTORIAL HAPUS MENFESS',
      description: 'hapus data menfess yang pernah kamu kirim berdasarkan id',
      format: `${ctx.prefix}${ctx.cmd || 'hapusmenfess'} <id>`,
      example: `${ctx.prefix}${ctx.cmd || 'hapusmenfess'} M0001`,
      notes: [
        'pengguna biasa hanya dapat menghapus menfess yang dia kirim',
        'menghapus data tidak menarik kembali pesan yang sudah masuk ke whatsapp tujuan'
      ]
    })

    try {
      if (!cleanText(ctx.text) || isHelpRequest(ctx)) return tutorial()
      if (await rejectIfCoolingDown(ctx, 'private:delete', 2_000)) return

      const senderJid = await normalizedSender(ctx)
      const id = normalizeId(ctx.args[0] || '')
      if (!id) return tutorial()

      const original = getPrivateMenfessById(id)
      if (!original) return ctx.reply(ctx.sock, ctx.jid, errorText(`menfess #${id} tidak ditemukan.`), ctx.msg)
      if (!ctx.isOwnerMsg && original.senderJid !== senderJid) {
        return ctx.reply(ctx.sock, ctx.jid, errorText('hanya pengirim asli yang dapat menghapus menfess ini.'), ctx.msg)
      }

      const removed = deletePrivateMenfess(id)
      if (!removed) return ctx.reply(ctx.sock, ctx.jid, errorText(`menfess #${id} tidak ditemukan.`), ctx.msg)

      await sendButton(
        ctx,
        ctx.jid,
        'HAPUS MENFESS',
        [
          `╭─[ 🗑️ ${toSmallCaps('MENFESS DIHAPUS')} ]`,
          `│ ⬡ ${toSmallCaps('id')}: \`#${id}\``,
          `│ ⬡ ${toSmallCaps('status')}: ${toSmallCaps('dihapus dari database menfess')}`,
          '╰─⬣',
          '',
          `> ⬡ _${toSmallCaps('pesan yang sudah terkirim ke whatsapp target tidak dapat ditarik kembali')}._`
        ].join('\n'),
        (button) => {
          button.addReply(toBoldSans('lihat daftar'), `${ctx.prefix}menfesslist`)
          button.addReply(toBoldSans('tutorial'), `${ctx.prefix}${ctx.cmd || 'hapusmenfess'} help`)
        },
        ctx.msg
      )
    } catch (error: any) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `${errorText('gagal menghapus menfess.')}\n\`\`\`\n${error?.message || error}\n\`\`\``,
        ctx.msg
      )
    }
  }
})

export default plugin
