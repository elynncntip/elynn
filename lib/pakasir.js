//---------------------[ LIB: PAKASIR ] -----------------------\\

import axios from 'axios'
import QRCode from 'qrcode'
import config from '../settings/settings.js'

function credentials() {
  const project = String(config?.pakasir?.projectSlug || '').trim()
  const apiKey = String(config?.pakasir?.apiKey || '').trim()
  const apiBase = String(config?.pakasir?.apiBase || 'https://app.pakasir.com/api').replace(/\/$/, '')
  if (!project || !apiKey) throw new Error('Pakasir belum dikonfigurasi di settings/settings-api.js')
  return { project, apiKey, apiBase }
}

export async function createPakasirTransaction(orderId, amount, method = 'qris') {
  const { project, apiKey, apiBase } = credentials()
  const nominal = Math.max(1, Math.floor(Number(amount) || 0))
  const response = await axios.post(`${apiBase}/transactioncreate/${encodeURIComponent(method)}`, {
    project,
    order_id: String(orderId),
    amount: nominal,
    api_key: apiKey
  }, { timeout: 30000, headers: { 'Content-Type': 'application/json' } })
  const payment = response.data?.payment
  if (!payment?.payment_number) throw new Error(response.data?.message || 'Pakasir tidak mengembalikan data pembayaran')
  if (String(payment.order_id) !== String(orderId)) throw new Error('Order ID Pakasir tidak cocok')
  if (Number(payment.amount) !== nominal) throw new Error('Nominal Pakasir tidak cocok')
  return payment
}

export async function getPakasirTransactionDetail(orderId, amount) {
  const { project, apiKey, apiBase } = credentials()
  const response = await axios.get(`${apiBase}/transactiondetail`, {
    timeout: 30000,
    params: {
      project,
      amount: Math.max(1, Math.floor(Number(amount) || 0)),
      order_id: String(orderId),
      api_key: apiKey
    }
  })
  const transaction = response.data?.transaction
  if (!transaction) return null
  if (String(transaction.order_id) !== String(orderId)) throw new Error('Order ID detail Pakasir tidak cocok')
  if (String(transaction.project) !== project) throw new Error('Project Pakasir tidak cocok')
  if (Number(transaction.amount) !== Math.max(1, Math.floor(Number(amount) || 0))) throw new Error('Nominal detail Pakasir tidak cocok')
  return transaction
}

export async function cancelPakasirTransaction(orderId, amount) {
  const { project, apiKey, apiBase } = credentials()
  const response = await axios.post(`${apiBase}/transactioncancel`, {
    project,
    order_id: String(orderId),
    amount: Math.max(1, Math.floor(Number(amount) || 0)),
    api_key: apiKey
  }, { timeout: 30000, headers: { 'Content-Type': 'application/json' } })
  return response.data
}

export async function pakasirQrToBuffer(qrString) {
  if (!qrString) throw new Error('QR string kosong')
  return QRCode.toBuffer(String(qrString), {
    type: 'png',
    width: 900,
    margin: 2,
    errorCorrectionLevel: 'M'
  })
}

export default { createPakasirTransaction, getPakasirTransactionDetail, cancelPakasirTransaction, pakasirQrToBuffer }
