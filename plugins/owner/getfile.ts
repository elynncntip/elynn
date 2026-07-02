//---------------------[ PLUGIN: OWNER / GETFILE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { existsSync, readdirSync, statSync, readFileSync } from 'fs'
import { resolve, relative, dirname, basename, join } from 'path'
import { fileURLToPath } from 'url'
import { randomUUID } from 'crypto'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = resolve(__dirname, '../..')
const BLOCKED_DIRS = new Set([
  'node_modules', '.git', 'session', 'sessions', 'auth',
  'temp', 'tmp', 'backups', '.tmp-zip'
])
const PAGE_SIZE = 18
const SESSION_TTL = 15 * 60_000
const MAX_FILE_BYTES = 25 * 1024 * 1024

type Session = {
  owner: string
  chat: string
  messageKey: any | null
  expires: number
}

const sessions: Map<string, Session> = globalThis.__getFileSessions || new Map()
globalThis.__getFileSessions = sessions

function encodePath(value: string) {
  return Buffer.from(value).toString('base64url')
}

function decodePath(value: string) {
  try {
    return Buffer.from(value, 'base64url').toString('utf8')
  } catch {
    return ''
  }
}

function safePath(input: string) {
  const clean = String(input || '.').trim().replace(/\\/g, '/').replace(/^\.\//, '') || '.'
  const absolute = resolve(PROJECT_ROOT, clean)

  if (absolute !== PROJECT_ROOT && !absolute.startsWith(`${PROJECT_ROOT}/`)) {
    return null
  }

  const rel = relative(PROJECT_ROOT, absolute).replace(/\\/g, '/') || '.'
  const parts = rel.split('/').filter(Boolean)

  if (parts.some(part => BLOCKED_DIRS.has(part))) {
    return null
  }
  if (rel === 'database/data' || rel.startsWith('database/data/')) {
    return null
  }

  return { absolute, rel }
}

function formatSize(size: number) {
  if (size < 1024) {
    return `${size} B`
  }
  if (size < 1024 ** 2) {
    return `${(size / 1024).toFixed(1)} KB`
  }
  return `${(size / 1024 ** 2).toFixed(1)} MB`
}

function buildInteractiveMessage(ctx: PluginCtx, token: string, target: { absolute: string, rel: string }, page: number) {
  const entries = readdirSync(target.absolute, { withFileTypes: true })
    .filter(entry => !!safePath(target.rel === '.' ? entry.name : `${target.rel}/${entry.name}`))
    .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name))

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE))
  const current = Math.min(Math.max(1, page), totalPages)
  const slice = entries.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const rows = []

  if (target.rel !== '.') {
    const parent = relative(PROJECT_ROOT, dirname(target.absolute)).replace(/\\/g, '/') || '.'
    rows.push({
      title: "⬆️ ..",
      description: "Kembali ke folder atas",
      id: `${ctx.prefix}getfile nav ${token} ${encodePath(parent)} 1`
    })
  }

  for (const entry of slice) {
    const childRel = target.rel === '.' ? entry.name : `${target.rel}/${entry.name}`
    const id = entry.isDirectory()
      ? `${ctx.prefix}getfile nav ${token} ${encodePath(childRel)} 1`
      : `${ctx.prefix}getfile fetch ${token} ${encodePath(childRel)}`

    const description = entry.isDirectory()
      ? 'Buka folder'
      : formatSize(statSync(join(PROJECT_ROOT, childRel)).size)

    rows.push({
      title: `${entry.isDirectory() ? '📁' : '📄'} ${entry.name}`,
      description: description,
      id: id
    })
  }

  const buttons = []

  buttons.push({
    name: "single_select",
    buttonParamsJson: JSON.stringify({
      title: "Pilih file atau folder",
      sections: [
        {
          title: "SOURCE PROJECT",
          highlight_label: "AMAN",
          rows: rows
        }
      ]
    })
  })

  if (current > 1) {
    buttons.push({
      name: "quick_reply",
      buttonParamsJson: JSON.stringify({
        display_text: "⬅️ Sebelumnya",
        id: `${ctx.prefix}getfile nav ${token} ${encodePath(target.rel)} ${current - 1}`
      })
    })
  }

  if (current < totalPages) {
    buttons.push({
      name: "quick_reply",
      buttonParamsJson: JSON.stringify({
        display_text: "Berikutnya ➡️",
        id: `${ctx.prefix}getfile nav ${token} ${encodePath(target.rel)} ${current + 1}`
      })
    })
  }

  return {
    header: {
      title: "🗂️ PROJECT FILES",
      hasMediaAttachment: false
    },
    body: {
      text: `Path: \`${target.rel}\`\nItem: ${entries.length} · Halaman ${current}/${totalPages}\n> Folder runtime dan data pengguna disembunyikan.`
    },
    footer: {
      text: ctx.config.botName
    },
    nativeFlowMessage: {
      messageParamsJson: JSON.stringify({
        bottom_sheet: {
          in_thread_buttons_limit: 2,
          divider_indices: [1, 2, 3, 4, 5, 999],
          list_title: "Silahkan pilih menu yang kamu inginkan",
          button_title: "🍅 Selengkapnya"
        },
        tap_target_configuration: {
          title: " X ",
          description: "bomboclard",
          canonical_url: "https://ourin.site",
          domain: "shop.example.com",
          button_index: 0
        }
      }),
      buttons: buttons
    }
  }
}

async function render(ctx: PluginCtx, token: string, target: { absolute: string, rel: string }, page: number) {
  const session = sessions.get(token)

  if (!session) {
    throw new Error('Sesi getfile tidak ditemukan')
  }

  const interactiveMessage = buildInteractiveMessage(ctx, token, target, page)

  const msg = ctx.generateWAMessageFromContent(ctx.jid, {
    viewOnceMessage: {
      message: {
        messageContextInfo: {},
        interactiveMessage: interactiveMessage
      }
    }
  }, { quoted: ctx.msg, userJid: ctx.sock.user?.id || ctx.sock.user?.jid })

  await ctx.sock.relayMessage(ctx.jid, msg.message, {
    messageId: msg.key.id
  })

  const oldKey = session.messageKey

  sessions.set(token, {
    ...session,
    messageKey: msg.key,
    expires: Date.now() + SESSION_TTL
  })

  if (oldKey && oldKey.id !== msg.key.id) {
    try {
      await ctx.sock.sendMessage(ctx.jid, { delete: oldKey })
    } catch {
    }
  }
}

const plugin: PluginDef = {
  command: 'getfile',
  aliases: ['projectfile'],
  description: '𝗺𝗲𝗻𝗲𝗹𝘂𝘀𝘂𝗿𝗶 𝗱𝗮𝗻 𝗺𝗲𝗻𝗴𝗮𝗺𝗯𝗶𝗹 𝗳𝗶𝗹𝗲 𝘀𝗼𝘂𝗿𝗰𝗲 𝗹𝗲𝘄𝗮𝘁 𝘀𝗮𝘁𝘂 𝗱𝗮𝗳𝘁𝗮𝗿 𝗶𝗻𝘁𝗲𝗿𝗮𝗸𝘁𝗶𝗳',
  emoji: '🗂️',
  category: 'owner',
  isOwner: true,
  ignoreFeatureBan: true,

  async run(ctx: PluginCtx) {
    for (const [id, session] of sessions) {
      if (session.expires < Date.now()) {
        sessions.delete(id)
      }
    }

    const owner = await ctx.normalizeLid(ctx.sender)
    const action = String(ctx.args[0] || '').toLowerCase()

    if (action === 'fetch') {
      const token = String(ctx.args[1] || '')
      const session = sessions.get(token)
      const requested = decodePath(ctx.args[2] || '')

      if (!session || session.expires < Date.now() || session.owner !== owner || session.chat !== ctx.jid) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜱᴇꜱɪ ɢᴇᴛꜰɪʟᴇ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ; ᴊᴀʟᴀɴᴋᴀɴ ᴜʟᴀɴɢ.', ctx.msg)
      }

      const target = safePath(requested)

      if (!target || !existsSync(target.absolute) || !statSync(target.absolute).isFile()) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴅɪʙʟᴏᴋɪʀ.', ctx.msg)
      }

      const size = statSync(target.absolute).size

      if (size > MAX_FILE_BYTES) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ʟᴇʙɪʜ ᴅᴀʀɪ 25 ᴍʙ.', ctx.msg)
      }

      return ctx.sendDocument(
        ctx.sock,
        ctx.jid,
        readFileSync(target.absolute),
        'application/octet-stream',
        basename(target.absolute),
        `ᴘʀᴏᴊᴇᴄᴛ: ${target.rel}`,
        ctx.msg
      )
    }

    if (action === 'nav') {
      const token = String(ctx.args[1] || '')
      const session = sessions.get(token)
      const target = safePath(decodePath(ctx.args[2] || ''))
      const page = Math.max(1, Number.parseInt(ctx.args[3] || '1', 10) || 1)

      if (!session || session.expires < Date.now() || session.owner !== owner || session.chat !== ctx.jid) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜱᴇꜱɪ ɢᴇᴛꜰɪʟᴇ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ; ᴊᴀʟᴀɴᴋᴀɴ ᴜʟᴀɴɢ.', ctx.msg)
      }

      if (!target || !existsSync(target.absolute) || !statSync(target.absolute).isDirectory()) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰᴏʟᴅᴇʀ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', ctx.msg)
      }

      return render(ctx, token, target, page)
    }

    const requested = safePath(ctx.text.trim() || '.')

    if (!requested || !existsSync(requested.absolute)) {
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘᴀᴛʜ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴅɪʙʟᴏᴋɪʀ.', ctx.msg)
    }

    if (statSync(requested.absolute).isFile()) {
      const size = statSync(requested.absolute).size

      if (size > MAX_FILE_BYTES) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ʟᴇʙɪʜ ᴅᴀʀɪ 25 ᴍʙ.', ctx.msg)
      }

      return ctx.sendDocument(
        ctx.sock,
        ctx.jid,
        readFileSync(requested.absolute),
        'application/octet-stream',
        basename(requested.absolute),
        `ᴘʀᴏᴊᴇᴄᴛ: ${requested.rel}`,
        ctx.msg
      )
    }

    const token = randomUUID().replace(/-/g, '').slice(0, 10)

    sessions.set(token, {
      owner,
      chat: ctx.jid,
      messageKey: null,
      expires: Date.now() + SESSION_TTL
    })

    await render(ctx, token, requested, 1)
  }
}

export default plugin
