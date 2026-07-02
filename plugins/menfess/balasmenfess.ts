//---------------------[ PLUGIN: MENFESS / BALASMENFESS ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  addPrivateMenfessReply,
  getPrivateMenfessById,
  isPrivateMenfessBanned,
  isPrivateMenfessEnabled
} from '../../database/menfess.js'
import {
  anonymousReplyBody,
  baseDef,
  checkRateLimit,
  cleanText,
  errorText,
  isHelpRequest,
  normalizedSender,
  parseIdAndText,
  sendButton,
  sendTutorial,
  toBoldSans,
  toSmallCaps,
  validateMessageText
} from './_shared.ts'

const plugin: PluginDef = baseDef({
  command: 'balasmenfess',
  aliases: ['replyfess'],
  description: toBoldSans('balas menfess secara anonim lewat private chat'),
  emoji: '💬',
  isPrivate: true,
  cooldown: 7_000,

  async run(ctx) {
    const tutorial = () => sendTutorial(ctx, {
      title: 'TUTORIAL BALAS MENFESS',
      description: 'balas percakapan menfess menggunakan id pesan',
      format: `${ctx.prefix}${ctx.cmd || 'balasmenfess'} <id> | <isi balasan>`,
      example: `${ctx.prefix}${ctx.cmd || 'balasmenfess'} M0001 | makasih, pesan kamu sudah aku baca`,
      notes: [
        'id tersedia pada pesan menfess yang kamu terima',
        'hanya pengirim dan penerima yang dapat membalas id tersebut',
        'identitas pembalas tetap dirahasiakan'
      ]
    })

    try {
      if (!cleanText(ctx.text) || isHelpRequest(ctx)) return tutorial()

      const senderJid = await normalizedSender(ctx)
      const { id, text } = parseIdAndText(ctx)
      if (!id || !text) return tutorial()

      const validationError = validateMessageText(text)
      if (validationError) return ctx.reply(ctx.sock, ctx.jid, validationError, ctx.msg)
      if (!isPrivateMenfessEnabled()) {
        return ctx.reply(ctx.sock, ctx.jid, errorText('fitur menfess sedang dinonaktifkan oleh owner.'), ctx.msg)
      }
      if (isPrivateMenfessBanned(senderJid)) {
        return ctx.reply(ctx.sock, ctx.jid, errorText('kamu diblokir dari fitur menfess.'), ctx.msg)
      }

      const original = getPrivateMenfessById(id)
      if (!original) {
        return ctx.reply(ctx.sock, ctx.jid, errorText(`menfess #${id} tidak ditemukan.`), ctx.msg)
      }
      if (![original.senderJid, original.targetJid].includes(senderJid)) {
        return ctx.reply(ctx.sock, ctx.jid, errorText('kamu bukan pihak yang terlibat dalam menfess ini.'), ctx.msg)
      }

      const wait = checkRateLimit('private:reply', senderJid, 7_000)
      if (wait) {
        return ctx.reply(ctx.sock, ctx.jid, errorText(`tunggu ${wait} detik sebelum membalas lagi.`), ctx.msg)
      }

      const destination = senderJid === original.senderJid ? original.targetJid : original.senderJid
      const saved = addPrivateMenfessReply({ id, senderJid, text, timestamp: Date.now() })
      if (!saved) return ctx.reply(ctx.sock, ctx.jid, errorText(`menfess #${id} tidak ditemukan.`), ctx.msg)

      await sendButton(
        ctx,
        destination,
        'BALASAN MENFESS',
        anonymousReplyBody(id, text, saved.reply.timestamp),
        (button) => button.addCopy(
          toBoldSans('salin format balasan'),
          `${ctx.prefix}balasmenfess ${id} | `
        )
      )

      await sendButton(
        ctx,
        ctx.jid,
        'BALASAN TERKIRIM',
        `> ⬡ ${toSmallCaps('balasan anonim untuk')} \`#${id}\` ${toSmallCaps('berhasil dikirim')}.`,
        (button) => button.addReply(toBoldSans('lihat detail'), `${ctx.prefix}menfessdetail ${id}`),
        ctx.msg
      )
    } catch (error: any) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `${errorText('gagal membalas menfess.')}\n\`\`\`\n${error?.message || error}\n\`\`\``,
        ctx.msg
      )
    }
  }
})

export default plugin
