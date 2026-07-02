//---------------------[ PLUGIN: MENFESS / MENFESSDETAIL ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  getPrivateMenfessById
} from '../../database/menfess.js'
import {
  anonymousMessageBody,
  baseDef,
  cleanText,
  errorText,
  isHelpRequest,
  normalizeId,
  normalizedSender,
  preview,
  rejectIfCoolingDown,
  sendButton,
  sendTutorial,
  toBoldSans,
  toSmallCaps
} from './_shared.ts'

const plugin: PluginDef = baseDef({
  command: 'menfessdetail',
  aliases: ['fessdetail'],
  description: toBoldSans('lihat detail percakapan menfess berdasarkan id'),
  emoji: '🔎',
  isPrivate: true,
  cooldown: 3_000,

  async run(ctx) {
    const tutorial = () => sendTutorial(ctx, {
      title: 'TUTORIAL DETAIL MENFESS',
      description: 'buka isi dan balasan menfess berdasarkan id',
      format: `${ctx.prefix}${ctx.cmd || 'menfessdetail'} <id>`,
      example: `${ctx.prefix}${ctx.cmd || 'menfessdetail'} M0001`,
      notes: [
        'id dapat dilihat pada pesan atau daftar menfess',
        'detail hanya dapat dibuka oleh pengirim dan penerima'
      ]
    })

    try {
      if (!cleanText(ctx.text) || isHelpRequest(ctx)) return tutorial()
      if (await rejectIfCoolingDown(ctx, 'private:detail', 3_000)) return

      const senderJid = await normalizedSender(ctx)
      const id = normalizeId(ctx.args[0] || '')
      if (!id) return tutorial()

      const item = getPrivateMenfessById(id)
      if (!item) return ctx.reply(ctx.sock, ctx.jid, errorText(`menfess #${id} tidak ditemukan.`), ctx.msg)
      if (![item.senderJid, item.targetJid].includes(senderJid)) {
        return ctx.reply(ctx.sock, ctx.jid, errorText('kamu bukan pihak yang terlibat dalam menfess ini.'), ctx.msg)
      }

      const recentReplies = (item.replies || []).slice(-10)
      const replies = recentReplies.length
        ? [
            '',
            `╭─[ 💬 ${toSmallCaps('BALASAN TERBARU')} ]`,
            ...recentReplies.map((reply: any, index: number) => `│ ${index + 1}. ${preview(reply.text, 120)}`),
            '╰─⬣'
          ]
        : []

      await sendButton(
        ctx,
        ctx.jid,
        'DETAIL MENFESS',
        [anonymousMessageBody(item.id, item.text, item.timestamp, item.replies?.length || 0), ...replies].join('\n'),
        (button) => {
          button.addCopy(toBoldSans('salin format balasan'), `${ctx.prefix}balasmenfess ${item.id} | `)
          button.addReply(toBoldSans('kembali ke daftar'), `${ctx.prefix}menfesslist`)
          button.addReply(toBoldSans('tutorial'), `${ctx.prefix}${ctx.cmd || 'menfessdetail'} help`)
        },
        ctx.msg
      )
    } catch (error: any) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `${errorText('gagal membuka detail menfess.')}\n\`\`\`\n${error?.message || error}\n\`\`\``,
        ctx.msg
      )
    }
  }
})

export default plugin
