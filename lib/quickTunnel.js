//---------------------[ LIB: CLOUDFLARE QUICK TUNNEL ] -----------------------\\
//
// Dashboard di Vercel itu HTTPS, sedangkan dashboard API bot ini cuma bisa diakses
// via IP:PORT plain HTTP (server ga punya domain/SSL sendiri, dan Zexxo cuma pengguna
// panel Pterodactyl — ga punya akses shell buat setup reverse proxy manual). Browser
// modern SELALU block fetch() dari halaman HTTPS ke endpoint HTTP ("mixed content"),
// jadi API-nya harus di-expose lewat HTTPS biar dashboard bisa connect.
//
// TryCloudflare (quick tunnel) dipilih karena: gratis, gak perlu domain/akun
// Cloudflare, gak perlu akses shell manual — cukup di-spawn otomatis dari kode ini
// pas bot boot. Cloudflare generate subdomain acak *.trycloudflare.com yang HTTPS
// dan proxy ke port lokal bot. Catatan: ini "quick tunnel" resmi dari Cloudflare
// buat testing/dev, bukan yang punya SLA uptime — kalau butuh yang lebih permanen,
// baiknya nanti pasang custom domain + tunnel berbayar/terdaftar.

import { bin, install } from 'cloudflared'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import chalk from 'chalk'

let tunnelProcess = null
let tunnelUrl = null
let starting = null

export function getTunnelUrl() {
  return tunnelUrl
}

export async function startQuickTunnel(localPort) {
  if (starting) return starting
  starting = (async () => {
    try {
      if (!existsSync(bin)) {
        console.log(chalk.cyan('[ ✦ TUNNEL ] ') + 'Download cloudflared (sekali doang, di-cache buat next boot)...')
        await install(bin)
      }

      return await new Promise((resolvePromise) => {
        // --url nunjuk ke port LOKAL bot (127.0.0.1), bukan port publik Pterodactyl —
        // cloudflared yang jalan DI DALAM container ini yang bikin koneksi outbound ke
        // Cloudflare, jadi ga butuh port publik dibuka sama sekali buat tunnel ini kerja.
        tunnelProcess = spawn(bin, ['tunnel', '--url', `http://127.0.0.1:${localPort}`, '--no-autoupdate'])

        let resolved = false
        const urlPattern = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i

        const onData = (data) => {
          const text = data.toString()
          const match = text.match(urlPattern)
          if (match && !resolved) {
            resolved = true
            tunnelUrl = match[0]
            console.log(chalk.cyan('[ ✦ TUNNEL ] ') + chalk.green(`HTTPS aktif: ${tunnelUrl}`))
            console.log(chalk.cyan('[ ✦ TUNNEL ] ') + chalk.gray('Pakai URL ini (bukan IP:PORT) di dashboard "API BOT".'))
            resolvePromise(tunnelUrl)
          }
        }

        tunnelProcess.stdout.on('data', onData)
        tunnelProcess.stderr.on('data', onData) // cloudflared nulis log-nya ke stderr

        tunnelProcess.on('exit', (code) => {
          console.log(chalk.yellow(`[ ✦ TUNNEL ] cloudflared berhenti (code ${code}).`))
          tunnelUrl = null
          tunnelProcess = null
          starting = null
          if (!resolved) {
            resolved = true
            resolvePromise(null)
          }
        })

        tunnelProcess.on('error', (err) => {
          console.error(chalk.red('[ ✦ TUNNEL ] gagal jalanin cloudflared:'), err?.message || err)
          if (!resolved) {
            resolved = true
            resolvePromise(null)
          }
        })

        // Kalau dalam 20 detik belum ketemu URL-nya di log, jangan gantung selamanya —
        // biar dashboard API tetap jalan di HTTP biasa (fallback), tunnel dianggap gagal.
        setTimeout(() => {
          if (!resolved) {
            resolved = true
            console.warn(chalk.yellow('[ ✦ TUNNEL ] Timeout nunggu URL tunnel, lanjut tanpa HTTPS tunnel.'))
            resolvePromise(null)
          }
        }, 20_000)
      })
    } catch (err) {
      console.error(chalk.red('[ ✦ TUNNEL ] setup gagal:'), err?.message || err)
      return null
    }
  })()
  return starting
}

export function stopQuickTunnel() {
  if (tunnelProcess) {
    tunnelProcess.kill()
    tunnelProcess = null
    tunnelUrl = null
    starting = null
  }
}
