//---------------------[ PLUGIN: BIZSTORE / AMVERIF ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getTransaction, updateTransaction, withTransactionLock } from '../../database/storeTransactions.js'
import { verifyAlightAccount, formatAlightDuration } from '../../lib/alightMotion.js'

const plugin: PluginDef = {
  command: 'amverif', aliases: ['amverify'], description: '𝗺𝗲𝗺𝘃𝗲𝗿𝗶𝗳𝗶𝗸𝗮𝘀𝗶 𝗹𝗶𝗻𝗸 𝗔𝗹𝗶𝗴𝗵𝘁 𝗠𝗼𝘁𝗶𝗼𝗻', emoji: '📩', category: 'bizstore',
  async run(ctx: PluginCtx) {
    const separator = ctx.text.indexOf('|')
    if (separator < 1) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}amverif ID_TRANSAKSI|LINK_VERIFIKASI\``, ctx.msg)
    const id = ctx.text.slice(0, separator).trim().toUpperCase()
    const link = ctx.text.slice(separator + 1).trim()
    if (!/^https?:\/\//i.test(link)) return ctx.reply(ctx.sock, ctx.jid, 'Link verifikasi tidak valid.', ctx.msg)
    const buyer = await ctx.normalizeLid(ctx.sender)
    await withTransactionLock(id, async () => {
      const tx = getTransaction(id)
      if (!tx || tx.type !== 'alight_motion') throw new Error('Transaksi Alight Motion tidak ditemukan')
      if (!ctx.isOwnerMsg && tx.buyerJid !== buyer) throw new Error('Transaksi ini bukan milikmu')
      if (tx.status === 'completed') throw new Error('Transaksi sudah selesai')
      if (tx.status !== 'awaiting_verification') throw new Error(`Transaksi belum siap diverifikasi. Status: ${tx.status}`)
      const result = await verifyAlightAccount(tx.payload.email, link)
      const duration = formatAlightDuration(result.data?.duration || tx.payload?.duration)
      const updated = updateTransaction(id, {
        status: 'completed',
        completedAt: Date.now(),
        fulfillment: { ...(tx.fulfillment || {}), verifiedAt: Date.now(), duration }
      }, 'alight-verified')
      let privateDelivered = true
      try {
        await ctx.sock.sendMessage(updated.buyerJid, {
          text: `✅ *ALIGHT MOTION PREMIUM AKTIF*\n\nID transaksi: ${updated.id}\nEmail: ${updated.payload.email}\nDurasi: ${duration}\n\nLogin ke Alight Motion menggunakan opsi *Masuk dengan Email*, bukan Login dengan Google. Simpan email ini untuk antisipasi.`
        })
      } catch {
        privateDelivered = false
      }
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        privateDelivered
          ? `✅ Verifikasi transaksi *${updated.id}* berhasil.`
          : `✅ Verifikasi transaksi *${updated.id}* berhasil, tetapi pesan private gagal dikirim. Pembeli dapat mengecek status melalui ${ctx.prefix}transaksi ${updated.id}.`,
        ctx.msg
      )
    }).catch(async (error: any) => {
      await ctx.reply(ctx.sock, ctx.jid, `❌ Verifikasi gagal: ${error.message}`, ctx.msg)
    })
  }
}
export default plugin
