//---------------------[ LIB: STORE PAYMENT RUNTIME ] -----------------------\\

import { existsSync, readFileSync } from 'fs'
import config from '../settings/settings.js'
import { getStoreSettings } from '../database/storeSettings.js'
import { claimTransaction, createTransaction, getTransaction, listTransactions, updateTransaction, withTransactionLock } from '../database/storeTransactions.js'
import { cancelPakasirTransaction, createPakasirTransaction, getPakasirTransactionDetail, pakasirQrToBuffer } from './pakasir.js'
import { fulfillStoreTransaction } from './storeFulfillment.js'
import { releaseProductReservation, reserveProductStock } from '../database/storeProducts.js'

let runtimeSocket = null
let pollTimer = null
let pollRunning = false

function rupiah(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0)
}

function qrisMediaSource() {
  const source = config?.store?.qrisManual
  if (Buffer.isBuffer(source)) return source
  const value = String(source || '').trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) return { url: value }
  if (existsSync(value)) return readFileSync(value)
  return null
}

async function notify(sock, jid, text) {
  if (!jid) return
  await sock.sendMessage(jid, { text }).catch(() => {})
}

export async function completeStoreTransaction(sock, id, options = {}) {
  return withTransactionLock(id, async () => {
    const before = getTransaction(id)
    if (!before) throw new Error('Transaksi tidak ditemukan')
    if (before.status === 'completed') return before
    if (before.status === 'awaiting_verification') return before
    if (options.expectedType && before.type !== options.expectedType) throw new Error(`Transaksi ini bertipe ${before.type}, bukan ${options.expectedType}`)
    const claimed = claimTransaction(id, options.allowedStatuses || ['paid', 'processing', 'pending_payment'])
    if (!claimed) return getTransaction(id)
    try {
      const result = await fulfillStoreTransaction(sock, claimed)
      const updated = updateTransaction(id, {
        status: result.status || 'completed',
        ...(result.payload ? { payload: result.payload } : {}),
        fulfillment: { ...(claimed.fulfillment || {}), ...(result.fulfillment || {}) },
        completedAt: result.status === 'completed' ? Date.now() : undefined,
        error: null
      }, result.status === 'awaiting_verification' ? 'waiting-user-verification' : 'fulfilled')
      if (updated.sourceJid && updated.sourceJid !== updated.buyerJid) {
        await notify(sock, updated.sourceJid, `✅ Transaksi *${updated.id}* berhasil diproses. Hasil dikirim ke private chat pembeli.`)
      }
      return updated
    } catch (error) {
      updateTransaction(id, { status: 'processing', error: error.message }, 'fulfillment-failed-retryable')
      await notify(sock, claimed.buyerJid, `❌ Transaksi *${claimed.id}* gagal diproses: ${error.message}. Hubungi owner.`)
      throw error
    }
  })
}

async function sendManualInvoice(ctx, transaction) {
  const media = qrisMediaSource()
  const caption = `🧾 *INVOICE PEMBAYARAN MANUAL*\n\nID: ${transaction.id}\nJenis: ${transaction.type}\nNominal: ${rupiah(transaction.amount)}\nStatus: Menunggu pembayaran\n\nTransfer sesuai nominal, lalu kirim bukti pembayaran ke owner. Owner akan menjalankan .proses ${transaction.id} dan menyelesaikan pesanan setelah pembayaran dikonfirmasi.`
  if (!media) {
    throw new Error('QRIS manual belum dikonfigurasi atau file tidak dapat dibaca. Isi config.store.qrisManual di settings/settings.js')
  }
  await ctx.sock.sendMessage(ctx.jid, { image: media, caption, mentions: [transaction.buyerJid] }, { quoted: ctx.msg })
}

async function sendAutomaticInvoice(ctx, transaction) {
  const payment = await createPakasirTransaction(transaction.id, transaction.amount, 'qris')
  // Persist provider identity immediately. If QR generation/send fails, the caller
  // can cancel the exact invoice instead of leaving an untracked payable order.
  const updated = updateTransaction(transaction.id, {
    payment: {
      provider: 'pakasir',
      project: payment.project,
      orderId: payment.order_id,
      amount: payment.amount,
      fee: payment.fee,
      totalPayment: payment.total_payment,
      method: payment.payment_method,
      expiredAt: payment.expired_at
    }
  }, 'pakasir-created')
  const qr = await pakasirQrToBuffer(payment.payment_number)
  await ctx.sock.sendMessage(ctx.jid, {
    image: qr,
    caption: `⚡ *QRIS OTOMATIS PAKASIR*\n\nID: ${updated.id}\nNominal produk: ${rupiah(payment.amount)}\nTotal pembayaran: ${rupiah(payment.total_payment)}\nMetode: QRIS\nKadaluarsa: ${payment.expired_at}\n\nBayar QRIS ini. Bot mengecek status secara otomatis dan mengirim hasil pembelian ke private chat setelah pembayaran tervalidasi.`,
    mentions: [transaction.buyerJid]
  }, { quoted: ctx.msg })
  return updated
}

async function failAutomaticCheckoutSafely(transaction, error) {
  const current = getTransaction(transaction.id)
  if (!current?.payment?.provider) {
    updateTransaction(transaction.id, { status: 'failed', error: error.message }, 'pakasir-create-failed')
    if (transaction.type === 'product') releaseProductReservation(transaction.payload?.productId, transaction.id)
    return
  }

  try {
    await cancelPakasirTransaction(current.id, current.amount)
    updateTransaction(current.id, { status: 'cancelled', error: error.message }, 'pakasir-invoice-cancelled-after-send-failure')
    if (current.type === 'product') releaseProductReservation(current.payload?.productId, current.id)
  } catch (cancelError) {
    // Jangan melepas stok atau menandai gagal jika invoice eksternal mungkin masih
    // dapat dibayar. Poller tetap memvalidasi transaksi ini sampai lunas/kedaluwarsa.
    updateTransaction(current.id, {
      status: 'pending_payment',
      error: `Invoice dibuat tetapi gagal dikirim; pembatalan Pakasir juga gagal: ${cancelError.message}`
    }, 'pakasir-invoice-may-still-be-active')
  }
}

export async function createStoreCheckout(ctx, input) {
  const buyerJid = await ctx.normalizeLid(ctx.sender)
  const ownerFree = ctx.isOwnerMsg === true
  const paymentMode = ownerFree ? 'owner_free' : getStoreSettings().paymentMode
  const transaction = createTransaction({
    type: input.type,
    buyerJid,
    sourceJid: ctx.jid,
    amount: ownerFree ? 0 : input.amount,
    paymentMode,
    status: ownerFree ? 'paid' : 'pending_payment',
    payload: input.payload || {},
    payment: paymentMode === 'manual' ? { expiresAt: Date.now() + Math.max(60 * 60 * 1000, Number(config?.store?.manualInvoiceExpiryMs || 24 * 60 * 60 * 1000)) } : {}
  })

  if (input.type === 'product') {
    try {
      reserveProductStock(input.payload?.productId, transaction.id, Math.max(60 * 60 * 1000, Number(config?.store?.manualInvoiceExpiryMs || 24 * 60 * 60 * 1000)))
    } catch (error) {
      updateTransaction(transaction.id, { status: 'cancelled', error: error.message }, 'stock-reservation-failed')
      throw error
    }
  }

  if (ownerFree) {
    await ctx.reply(ctx.sock, ctx.jid, `👑 Owner gratis. Transaksi *${transaction.id}* langsung diproses tanpa pembayaran.`, ctx.msg)
    return completeStoreTransaction(ctx.sock, transaction.id, { expectedType: input.type, allowedStatuses: ['paid'] })
  }

  if (paymentMode === 'automatic') {
    try {
      return await sendAutomaticInvoice(ctx, transaction)
    } catch (error) {
      await failAutomaticCheckoutSafely(transaction, error)
      throw error
    }
  }

  try {
    await sendManualInvoice(ctx, transaction)
    return transaction
  } catch (error) {
    updateTransaction(transaction.id, { status: 'failed', error: error.message }, 'manual-invoice-send-failed')
    if (transaction.type === 'product') releaseProductReservation(transaction.payload?.productId, transaction.id)
    throw error
  }
}

async function pollAutomaticTransactions() {
  if (!runtimeSocket || pollRunning) return
  pollRunning = true
  try {
    const allPending = listTransactions({ status: ['pending_payment'] }).slice(0, 100)
    for (const stale of allPending.filter(item => item.paymentMode === 'manual' && item.payment?.expiresAt && Number(item.payment.expiresAt) < Date.now())) {
      updateTransaction(stale.id, { status: 'expired' }, 'manual-invoice-expired')
      if (stale.type === 'product') releaseProductReservation(stale.payload?.productId, stale.id)
      await notify(runtimeSocket, stale.buyerJid, `⌛ Invoice manual *${stale.id}* sudah kedaluwarsa.`)
    }
    const pending = allPending.filter(item => item.paymentMode === 'automatic' && item.payment?.provider === 'pakasir').slice(0, 50)
    for (const transaction of pending) {
      try {
        // Selalu verifikasi provider lebih dulu. Pembayaran yang selesai tepat sebelum
        // expiry tidak boleh salah ditandai kedaluwarsa hanya karena bot sempat offline.
        const detail = await getPakasirTransactionDetail(transaction.id, transaction.amount)
        if (detail?.status === 'completed') {
          updateTransaction(transaction.id, {
            status: 'paid',
            payment: { ...transaction.payment, status: detail.status, completedAt: detail.completed_at }
          }, 'payment-verified')
          await notify(runtimeSocket, transaction.buyerJid, `✅ Pembayaran transaksi *${transaction.id}* sudah terverifikasi. Pesanan sedang diproses.`)
          await completeStoreTransaction(runtimeSocket, transaction.id, { expectedType: transaction.type, allowedStatuses: ['paid'] })
          continue
        }

        const expiresAt = transaction.payment?.expiredAt ? Date.parse(transaction.payment.expiredAt) : NaN
        if (Number.isFinite(expiresAt) && expiresAt < Date.now()) {
          updateTransaction(transaction.id, { status: 'expired', payment: { ...transaction.payment, status: detail?.status || 'expired' } }, 'payment-expired')
          if (transaction.type === 'product') releaseProductReservation(transaction.payload?.productId, transaction.id)
          await notify(runtimeSocket, transaction.buyerJid, `⌛ Pembayaran transaksi *${transaction.id}* sudah kadaluarsa.`)
        }
      } catch (error) {
        console.error(`[STORE POLL ${transaction.id}]`, error.message)
      }
    }
  } finally {
    pollRunning = false
  }
}

export function initializeStoreRuntime(sock) {
  runtimeSocket = sock
  if (pollTimer) clearInterval(pollTimer)
  const interval = Math.max(10000, Number(config?.pakasir?.pollIntervalMs || 15000))
  pollTimer = setInterval(() => { pollAutomaticTransactions().catch(() => {}) }, interval)
  pollTimer.unref?.()
  setTimeout(() => { pollAutomaticTransactions().catch(() => {}) }, 5000).unref?.()
}

export function stopStoreRuntime() {
  if (pollTimer) clearInterval(pollTimer)
  pollTimer = null
  runtimeSocket = null
}

export { rupiah }
export default { createStoreCheckout, completeStoreTransaction, initializeStoreRuntime, stopStoreRuntime, rupiah }
