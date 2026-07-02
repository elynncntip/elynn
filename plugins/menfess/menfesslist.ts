//---------------------[ PLUGIN: MENFESS / MENFESSLIST ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  listPrivateMenfessForUser
} from '../../database/menfess.js'
import {
  baseDef,
  errorText,
  formatDate,
  isHelpRequest,
  normalizedSender,
  preview,
  rejectIfCoolingDown,
  sendButton,
  sendTutorial,
  toBoldSans,
  toSmallCaps
} from './_shared.ts'

const plugin: PluginDef = baseDef({
  command: 'menfesslist',
  aliases: ['listfess'],
  description: toBoldSans('lihat daftar percakapan menfess milikmu'),
  emoji: '📚',
  isPrivate: true,
  cooldown: 4_000,

  async run(ctx) {
    const tutorial = () => sendTutorial(ctx, {
      title: 'TUTORIAL LIST MENFESS',
      description: 'lihat sepuluh percakapan menfess terbaru yang melibatkan akunmu',
      format: `${ctx.prefix}${ctx.cmd || 'menfesslist'}`,
      example: `${ctx.prefix}${ctx.cmd || 'menfesslist'}`,
      notes: [
        'daftar hanya menampilkan menfess yang kamu kirim atau terima',
        'gunakan command detail untuk membaca isi lengkap berdasarkan id'
      ]
    })

    try {
      if (isHelpRequest(ctx)) return tutorial()
      if (await rejectIfCoolingDown(ctx, 'private:list', 4_000)) return

      const senderJid = await normalizedSender(ctx)
      const messages = listPrivateMenfessForUser(senderJid, 10)
      if (!messages.length) {
        return sendButton(
          ctx,
          ctx.jid,
          'DAFTAR MENFESS',
          [
            `╭─[ 📚 ${toSmallCaps('BELUM ADA MENFESS')} ]`,
            `│ ⬡ ${toSmallCaps('kamu belum mengirim atau menerima menfess')}`,
            '╰─⬣',
            '',
            `> ⬡ _${toSmallCaps('ketik menfess tanpa isi untuk membuka tutorial pengiriman')}._`
          ].join('\n'),
          (button) => {
            button.addReply(toBoldSans('tutorial kirim'), `${ctx.prefix}menfess`)
            button.addReply(toBoldSans('tutorial daftar'), `${ctx.prefix}${ctx.cmd || 'menfesslist'} help`)
          },
          ctx.msg
        )
      }

      const body = [
        `╭─[ 📚 ${toSmallCaps('DAFTAR MENFESS')} ]`,
        `│ ⬡ ${toSmallCaps('menampilkan')}: ${messages.length} ${toSmallCaps('percakapan terbaru')}`,
        '╰─⬣',
        '',
        ...messages.map((item: any, index: number) => {
          const role = item.senderJid === senderJid ? toSmallCaps('dikirim') : toSmallCaps('diterima')
          return `${index + 1}. \`#${item.id}\` • ${role}\n   ${preview(item.text, 58)} (${item.replies?.length || 0} ${toSmallCaps('balasan')})`
        })
      ].join('\n')

      await sendButton(ctx, ctx.jid, 'MENFESS TERBARU', body, (button) => {
        button.addSelection(toBoldSans('pilih menfess'))
        button.makeSection(toBoldSans('MENFESS MILIKMU'), toBoldSans('terbaru'))
        for (const item of messages) {
          const role = item.senderJid === senderJid ? 'dikirim' : 'diterima'
          button.makeRow(
            toBoldSans(`#${item.id} • ${role}`),
            toBoldSans(preview(item.text, 45)),
            toBoldSans(`${formatDate(item.timestamp)} • ${item.replies?.length || 0} balasan`),
            `${ctx.prefix}menfessdetail ${item.id}`
          )
        }
        button.addReply(toBoldSans('tutorial'), `${ctx.prefix}${ctx.cmd || 'menfesslist'} help`)
      }, ctx.msg)
    } catch (error: any) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `${errorText('gagal memuat daftar menfess.')}\n\`\`\`\n${error?.message || error}\n\`\`\``,
        ctx.msg
      )
    }
  }
})

export default plugin
