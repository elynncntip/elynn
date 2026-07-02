//---------------------[ LIB: STORE FULFILLMENT CORE ] -----------------------\\

import crypto from 'crypto'
import config from '../settings/settings.js'
import { getProductById, popProductStock, restoreProductStock } from '../database/storeProducts.js'
import { updateTransaction } from '../database/storeTransactions.js'
import { createUser, createServer, PANEL_CONFIG } from './panel.js'
import { createDroplet, getDroplet, publicIpv4, waitForDroplet } from '../database/vps.js'
import { getPanelPackage } from '../settings/settings-harga.js'
import { sendAlightVerification } from './alightMotion.js'

function cleanUsername(value) {
  const normalized = String(value || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24)
  if (!normalized || normalized.length < 3) throw new Error('Username minimal 3 karakter dan hanya boleh huruf, angka, _ atau -')
  return normalized
}

function strongPassword(length = 16) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
  let result = ''
  for (let index = 0; index < length; index++) result += alphabet[crypto.randomInt(0, alphabet.length)]
  return result
}

function panelEmail(username) {
  const domain = String(config?.store?.panelEmailDomain || 'elynn.xyz').replace(/^@/, '').trim()
  return `${username}@${domain}`
}

async function sendPrivate(sock, jid, content) {
  await sock.sendMessage(jid, content)
}

async function fulfillProduct(sock, transaction) {
  const originalPayload = transaction.payload || {}
  const productId = originalPayload.productId
  let product = getProductById(productId)
  let unit = originalPayload.deliveryUnit || null
  let poppedNow = false

  if (!unit) {
    const claimedStock = popProductStock(productId, transaction.id)
    product = claimedStock.product
    unit = claimedStock.unit
    poppedNow = true
    updateTransaction(transaction.id, {
      payload: {
        ...originalPayload,
        deliveryUnit: unit,
        deliveryProduct: { name: product.name, category: product.category }
      }
    }, 'product-unit-claimed')
  }

  if (!product) throw new Error('Produk tidak ditemukan setelah stok diklaim')
  const productName = originalPayload.deliveryProduct?.name || product.name
  const productCategory = originalPayload.deliveryProduct?.category || product.category

  try {
    await sendPrivate(sock, transaction.buyerJid, {
      text: `✅ *PESANAN SELESAI*\n\nID transaksi: ${transaction.id}\nProduk: ${productName}\nKategori: ${productCategory}\n\n*ISI PRODUK*\n${unit.content}\n\nSimpan data ini dengan aman. Stok tersisa: ${product.stock.length}.`
    })
  } catch (error) {
    if (poppedNow) {
      restoreProductStock(productId, unit, transaction.id)
      updateTransaction(transaction.id, { payload: originalPayload }, 'product-delivery-rolled-back')
    }
    throw error
  }

  return {
    status: 'completed',
    payload: { productId, productName, category: productCategory },
    fulfillment: { productId, stockUnitId: unit.id, deliveredAt: Date.now() }
  }
}

async function fulfillPanel(sock, transaction) {
  const originalPayload = transaction.payload || {}
  const username = cleanUsername(originalPayload.username)
  const packageInfo = getPanelPackage(originalPayload.packageKey)
  if (!packageInfo) throw new Error('Paket panel tidak ditemukan')

  const password = String(originalPayload.password || strongPassword())
  const email = String(originalPayload.email || panelEmail(username))
  let payload = { ...originalPayload, username, password, email }
  if (!originalPayload.password || !originalPayload.email) {
    updateTransaction(transaction.id, { payload }, 'panel-credentials-prepared')
  }

  let userId = payload.userId
  if (!userId) {
    const user = await createUser(username, password, email, false)
    userId = user.id
    payload = { ...payload, userId }
    updateTransaction(transaction.id, { payload }, 'panel-user-created')
  }

  let serverId = payload.serverId
  if (!serverId) {
    const server = await createServer(username, userId, packageInfo.memory, packageInfo.disk, packageInfo.cpu)
    if (!server?.id) throw new Error('Panel tidak mengembalikan ID server')
    serverId = server.id
    payload = { ...payload, serverId }
    updateTransaction(transaction.id, { payload }, 'panel-server-created')
  }

  await sendPrivate(sock, transaction.buyerJid, {
    text: `✅ *PANEL HOSTING BERHASIL DIBUAT*\n\nID transaksi: ${transaction.id}\nDomain: ${PANEL_CONFIG.url}\nUsername: ${username}\nEmail: ${email}\nPassword: ${password}\nPaket: ${packageInfo.label}\nServer ID: ${serverId || '-'}\n\n*TOS SINGKAT*\n• Dilarang mining, DDoS, phishing, dan aktivitas ilegal.\n• Simpan kredensial sendiri.\n• Garansi mengikuti kesepakatan toko.\n\nLogin: ${PANEL_CONFIG.url}`
  })
  return { status: 'completed', payload: { packageKey: packageInfo.key, username, email, userId, serverId }, fulfillment: { userId, serverId, username, email, packageKey: packageInfo.key, deliveredAt: Date.now() } }
}

async function fulfillAdmin(sock, transaction) {
  const originalPayload = transaction.payload || {}
  const username = cleanUsername(originalPayload.username)
  const password = String(originalPayload.password || strongPassword())
  const email = String(originalPayload.email || panelEmail(username))
  let payload = { ...originalPayload, username, password, email }
  if (!originalPayload.password || !originalPayload.email) {
    updateTransaction(transaction.id, { payload }, 'admin-credentials-prepared')
  }

  let userId = payload.userId
  if (!userId) {
    const user = await createUser(username, password, email, true)
    userId = user.id
    payload = { ...payload, userId }
    updateTransaction(transaction.id, { payload }, 'admin-user-created')
  }

  await sendPrivate(sock, transaction.buyerJid, {
    text: `✅ *ADMIN PANEL BERHASIL DIBUAT*\n\nID transaksi: ${transaction.id}\nDomain: ${PANEL_CONFIG.url}\nUsername: ${username}\nEmail: ${email}\nPassword: ${password}\nAkses: Root Admin\n\nJangan membagikan kredensial ini kepada siapa pun.`
  })
  return { status: 'completed', payload: { username, email, userId }, fulfillment: { userId, username, email, deliveredAt: Date.now() } }
}

async function fulfillVps(sock, transaction) {
  const payload = transaction.payload || {}
  const password = String(payload.rootPassword || strongPassword(20))
  const persistedPayload = { ...payload, rootPassword: password }

  // Simpan password sebelum request create. Retry fulfillment akan memakai password
  // yang sama dan tidak menghasilkan kredensial palsu untuk droplet yang sudah ada.
  if (!payload.rootPassword) {
    updateTransaction(transaction.id, { payload: persistedPayload }, 'vps-credentials-prepared')
  }

  const userData = `#cloud-config\nssh_pwauth: true\ndisable_root: false\nchpasswd:\n  expire: false\n  list: |\n    root:${password}\nruncmd:\n  - sed -i 's/^#\\?PermitRootLogin.*/PermitRootLogin yes/' /etc/ssh/sshd_config\n  - systemctl restart ssh || systemctl restart sshd || true\n`
  let droplet = payload.dropletId ? await getDroplet(payload.dropletId).catch(() => null) : null
  if (!droplet) {
    droplet = await createDroplet({
      name: payload.hostname,
      size: payload.size,
      region: payload.region,
      image: payload.image,
      user_data: userData
    })
    if (!droplet?.id) throw new Error('DigitalOcean tidak mengembalikan ID droplet')
    updateTransaction(transaction.id, { payload: { ...persistedPayload, dropletId: droplet.id } }, 'droplet-created')
  }
  const ready = await waitForDroplet(droplet.id, item => item?.status === 'active' && Boolean(publicIpv4(item)), 300000)
  const ip = publicIpv4(ready)
  await sendPrivate(sock, transaction.buyerJid, {
    text: `✅ *VPS BERHASIL DIBUAT*\n\nID transaksi: ${transaction.id}\nDroplet ID: ${ready.id}\nHostname: ${ready.name}\nIP: ${ip}\nUser: root\nPassword: ${password}\nSize: ${ready.size_slug}\nRegion: ${ready.region?.slug || payload.region}\nOS: ${payload.image}\n\nSegera login, ganti password root, lalu simpan kredensial di tempat aman.`
  })
  return { status: 'completed', payload: { hostname: payload.hostname, size: payload.size, region: payload.region, image: payload.image, dropletId: ready.id }, fulfillment: { dropletId: ready.id, ip, hostname: ready.name, deliveredAt: Date.now() } }
}

async function fulfillAlightMotion(sock, transaction) {
  const originalPayload = transaction.payload || {}
  const email = String(originalPayload.email || '').trim()
  if (!email.includes('@')) throw new Error('Email Alight Motion tidak valid')

  let verificationSentAt = Number(originalPayload.verificationSentAt || 0)
  if (!verificationSentAt) {
    await sendAlightVerification(email)
    verificationSentAt = Date.now()
    updateTransaction(transaction.id, {
      payload: { ...originalPayload, email, verificationSentAt }
    }, 'alight-verification-sent')
  }

  await sendPrivate(sock, transaction.buyerJid, {
    text: `📩 *VERIFIKASI ALIGHT MOTION TERKIRIM*\n\nID transaksi: ${transaction.id}\nEmail: ${email}\n\n1. Buka Inbox atau Spam.\n2. Cari email dari noreply@alight-creative.firebaseapp.com.\n3. Tekan dan tahan tombol “Login ke Alight Creative”.\n4. Salin alamat link, jangan dibuka langsung.\n5. Kirim ke bot dengan format:\n.amverif ${transaction.id}|<link_verifikasi>\n\nTransaksi akan selesai setelah link berhasil diverifikasi.`
  })
  return {
    status: 'awaiting_verification',
    payload: { ...originalPayload, email, verificationSentAt },
    fulfillment: { email, verificationSentAt }
  }
}

export async function fulfillStoreTransaction(sock, transaction) {
  if (!sock) throw new Error('Socket WhatsApp belum siap')
  switch (transaction.type) {
    case 'product': return fulfillProduct(sock, transaction)
    case 'panel': return fulfillPanel(sock, transaction)
    case 'admin_panel': return fulfillAdmin(sock, transaction)
    case 'vps': return fulfillVps(sock, transaction)
    case 'alight_motion': return fulfillAlightMotion(sock, transaction)
    default: throw new Error(`Jenis transaksi tidak didukung: ${transaction.type}`)
  }
}

export default { fulfillStoreTransaction }
