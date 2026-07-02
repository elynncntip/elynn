//---------------------[ PLUGIN: BIZSTORE / TRANSAKSI ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getTransaction, listTransactions } from '../../database/storeTransactions.js'
import { rupiah } from '../../lib/storeRuntime.js'

const plugin: PluginDef = {
  command: 'transaksi', aliases: ['trx', 'invoice'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝘀𝘁𝗮𝘁𝘂𝘀 𝘁𝗿𝗮𝗻𝘀𝗮𝗸𝘀𝗶', emoji: '🧾', category: 'bizstore',
  async run(ctx: PluginCtx) {
    const id = String(ctx.args[0] || '').toUpperCase()
    const buyer = await ctx.normalizeLid(ctx.sender)
    if (id) {
      const tx = getTransaction(id)
      if (!tx || (!ctx.isOwnerMsg && tx.buyerJid !== buyer)) return ctx.reply(ctx.sock, ctx.jid, 'Transaksi tidak ditemukan atau bukan milikmu.', ctx.msg)
      return ctx.reply(ctx.sock, ctx.jid, `🧾 *DETAIL TRANSAKSI*\n\nID: ${tx.id}\nJenis: ${tx.type}\nNominal: ${rupiah(tx.amount)}\nPembayaran: ${tx.paymentMode}\nStatus: ${tx.status}\nDibuat: ${new Date(tx.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}${tx.error ? `\nError: ${tx.error}` : ''}`, ctx.msg)
    }
    const rows = listTransactions(ctx.isOwnerMsg ? {} : { buyerJid: buyer }).slice(0, 10)
    if (!rows.length) return ctx.reply(ctx.sock, ctx.jid, 'Belum ada transaksi.', ctx.msg)
    const text = rows.map(item => `• ${item.id} — ${item.type} — ${rupiah(item.amount)} — ${item.status}`).join('\n')
    await ctx.reply(ctx.sock, ctx.jid, `🧾 *10 TRANSAKSI TERBARU*\n\n${text}\n\nDetail: \`${ctx.prefix}transaksi <id>\``, ctx.msg)
  }
}
export default plugin
