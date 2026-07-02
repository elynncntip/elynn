//---------------------[ PLUGIN: MENFESS / MENFESSSTATS ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  getPrivateMenfessStats,
  getPrivateSystemStats
} from '../../database/menfess.js'
import {
  baseDef,
  dayKey,
  errorText,
  isHelpRequest,
  normalizedSender,
  rejectIfCoolingDown,
  sendButton,
  sendTutorial,
  toBoldSans,
  toSmallCaps
} from './_shared.ts'

const plugin: PluginDef = baseDef({
  command: 'menfessstats',
  aliases: ['fessstats'],
  description: toBoldSans('lihat statistik menfess melalui private chat'),
  emoji: '📊',
  isPrivate: true,
  cooldown: 5_000,

  async run(ctx) {
    const tutorial = () => sendTutorial(ctx, {
      title: 'TUTORIAL STATS MENFESS',
      description: 'lihat statistik menfess milikmu tanpa membuka identitas pengguna lain',
      format: `${ctx.prefix}${ctx.cmd || 'menfessstats'}`,
      example: `${ctx.prefix}${ctx.cmd || 'menfessstats'}`,
      notes: [
        'pengguna biasa hanya melihat statistik miliknya sendiri',
        'owner melihat statistik sistem global tanpa daftar identitas'
      ]
    })

    try {
      if (isHelpRequest(ctx)) return tutorial()
      if (await rejectIfCoolingDown(ctx, 'private:stats', 5_000)) return

      const senderJid = await normalizedSender(ctx)
      const own = getPrivateMenfessStats(senderJid, dayKey())
      const global = ctx.isOwnerMsg ? getPrivateSystemStats(dayKey()) : null

      const ownLines = [
        `╭─[ 📊 ${toSmallCaps('STATISTIK MILIKMU')} ]`,
        `│ ⬡ ${toSmallCaps('terkirim')}: ${own.sent}`,
        `│ ⬡ ${toSmallCaps('diterima')}: ${own.received}`,
        `│ ⬡ ${toSmallCaps('terkirim hari ini')}: ${own.sentToday}`,
        `│ ⬡ ${toSmallCaps('balasan yang kamu kirim')}: ${own.repliesSent}`,
        `│ ⬡ ${toSmallCaps('percakapan aktif')}: ${own.activeConversations}`,
        '╰─⬣'
      ]

      const globalLines = global
        ? [
            '',
            `╭─[ 🌐 ${toSmallCaps('STATISTIK GLOBAL')} ]`,
            `│ ⬡ ${toSmallCaps('status')}: ${global.enabled ? toSmallCaps('aktif') : toSmallCaps('nonaktif')}`,
            `│ ⬡ ${toSmallCaps('total terkirim')}: ${global.totalSent}`,
            `│ ⬡ ${toSmallCaps('terkirim hari ini')}: ${global.todaySent}`,
            `│ ⬡ ${toSmallCaps('percakapan tersimpan')}: ${global.activeMessages}`,
            `│ ⬡ ${toSmallCaps('pengguna diblokir')}: ${global.bannedUsers}`,
            `│ ⬡ ${toSmallCaps('top sender anonim')}: ${global.topSenderCount} ${toSmallCaps('menfess')}`,
            '╰─⬣'
          ]
        : []

      await sendButton(
        ctx,
        ctx.jid,
        'STATISTIK MENFESS',
        [
          ...ownLines,
          ...globalLines,
          '',
          `> ⬡ _${toSmallCaps('statistik tidak menampilkan nomor atau jid pengguna lain')}._`
        ].join('\n'),
        (button) => {
          button.addReply(toBoldSans('lihat daftar'), `${ctx.prefix}menfesslist`)
          button.addReply(toBoldSans('tutorial'), `${ctx.prefix}${ctx.cmd || 'menfessstats'} help`)
        },
        ctx.msg
      )
    } catch (error: any) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `${errorText('gagal memuat statistik menfess.')}\n\`\`\`\n${error?.message || error}\n\`\`\``,
        ctx.msg
      )
    }
  }
})

export default plugin
