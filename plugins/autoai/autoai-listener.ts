//---------------------[ PLUGIN: AUTOAI / GPT-5 MINI LISTENER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { appendAutoAiHistory, getAutoAiHistory, getAutoAiSettings, historyKey, isAutoAiEnabled } from '../../database/autoai.js'
import { getRegisteredCommands, pluginRegistry, runPlugin } from '../../src/elynnplug.js'
import { askAutoAi } from '../../lib/scrape/autoai.js'
import { ButtonV2 } from '../../lib/rich.js'

const inFlight = new Set<string>()
const pendingContext = new Map<string, PluginCtx>()
const lastConfigWarning = new Map<string, number>()

const BLOCKED_COMMAND = /(?:owner|seller|panel|vps|subdo|premium|nsfw|ban|kick|promote|demote|delete|del|remove|add|set|create|broadcast|spam|bug|crash|join|leave|revoke|reset|shutdown|restart|topup|pulsa|payment|transaksi)/i
const SAFE_CATEGORIES = new Set(['downloader', 'search', 'stalk', 'tools', 'utilitas'])
const EXTRA_SAFE = new Set(['rpgprofile', 'stats', 'skilltree', 'inventory', 'leaderboard'])

type ToolDirective = { action: 'run_bot_command'; command: string; arguments: string }


function splitAnswer(text: string, maxLength = 3600) {
  const source = String(text || '').trim()
  if (!source) return []
  const chunks: string[] = []
  let remaining = source
  while (remaining.length > maxLength) {
    let cut = remaining.lastIndexOf('\n', maxLength)
    if (cut < Math.floor(maxLength * 0.55)) cut = remaining.lastIndexOf(' ', maxLength)
    if (cut < Math.floor(maxLength * 0.55)) cut = maxLength
    chunks.push(remaining.slice(0, cut).trim())
    remaining = remaining.slice(cut).trim()
  }
  if (remaining) chunks.push(remaining)
  return chunks
}

async function sendAiAnswerCard(ctx: PluginCtx, content: string, fallback: boolean) {
  const chunks = splitAnswer(content)
  for (let index = 0; index < chunks.length; index++) {
    const card = new ButtonV2(ctx.sock)
    card
      .setTitle('🤖 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜')
      .setSubtitle(chunks.length > 1 ? `Jawaban ${index + 1}/${chunks.length}` : 'Jawaban AI')
      .setBody(chunks[index])
      .setFooter(`${ctx.config.botName || 'ElynnBot'} • ${fallback ? 'backup provider' : 'GPT-5 Mini'}`)
      .addButton('◉ 𝗔𝗜 𝗠𝗘𝗡𝗨', `${ctx.prefix}aimenu`)
    await card.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}

function safeCommands(groupChat: boolean) {
  return getRegisteredCommands().filter(item => {
    const entry: any = pluginRegistry.get(item.command)
    if (!entry || item.hidden || entry.isOwner || entry.isPremium || entry.isAdmin || entry.isBotAdmin || entry.needsQuoted || entry.isGroup) return false
    if (groupChat && entry.isPrivate) return false
    if (BLOCKED_COMMAND.test(item.command)) return false
    return SAFE_CATEGORIES.has(item.category) || EXTRA_SAFE.has(item.command)
  }).slice(0, 80)
}

function autoAiKey(ctx: PluginCtx) {
  return String(ctx.config?.autoAi?.apiKey || '').trim()
}

function hasAutoAiProvider(ctx: PluginCtx) {
  return Boolean(autoAiKey(ctx) || String(ctx.config?.autoAi?.fallbackUrl || '').trim())
}

function extractJsonCandidates(text: string) {
  const candidates = [text.trim()]
  for (const match of text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) candidates.push(match[1].trim())
  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first >= 0 && last > first) candidates.push(text.slice(first, last + 1))
  return [...new Set(candidates)]
}

function parseDirective(text: string): ToolDirective | null {
  for (const candidate of extractJsonCandidates(text)) {
    try {
      const parsed = JSON.parse(candidate)
      if (parsed?.action !== 'run_bot_command') continue
      const command = String(parsed?.command || '').trim().toLowerCase()
      const args = String(parsed?.arguments || '').trim()
      if (command) return { action: 'run_bot_command', command, arguments: args }
    } catch {}
  }
  return null
}

function buildPrompt(systemPrompt: string, history: Array<{ role: string; content: string }>, commands: any[]) {
  const commandSummary = commands.map(item => `- ${item.command}: ${item.description || item.category}`).join('\n')
  const transcript = history.slice(-24).map(item => `${item.role === 'assistant' ? 'ELYNN' : 'USER'}: ${item.content}`).join('\n')
  return `${systemPrompt}

Kamu berjalan sebagai Elynn AI di WhatsApp. Jawab dalam bahasa pengguna. Jangan menyebut nama model dasar.
Konteks grup memakai label nama/nomor agar percakapan antaranggota dapat dibedakan.

Kamu boleh menjalankan tepat satu command aman bila permintaan benar-benar membutuhkan fitur bot. Untuk menjalankannya, balas HANYA JSON valid tanpa markdown:
{"action":"run_bot_command","command":"nama_command","arguments":"argumen mentah"}
Command hanya boleh dipilih dari daftar berikut. Jangan mengarang command dan jangan menjalankan transaksi, moderasi, owner, atau fitur sensitif:
${commandSummary || '- tidak ada command aman'}

Bila tidak perlu command, beri jawaban normal. Jangan mengaku sudah menjalankan fitur jika tidak mengeluarkan JSON tersebut.

RIWAYAT:
${transcript || '(belum ada)'}

Balas pesan USER terakhir sekarang.`
}

const plugin: PluginDef = {
  onAllMessages: true,
  category: 'ai',
  description: '𝗘𝗹𝘆𝗻𝗻 𝗔𝗜 𝗼𝘁𝗼𝗺𝗮𝘁𝗶𝘀 𝗯𝗲𝗿𝗯𝗮𝘀𝗶𝘀 𝗚𝗣𝗧-5 𝗠𝗶𝗻𝗶 𝗱𝗲𝗻𝗴𝗮𝗻 𝗳𝗮𝗹𝗹𝗯𝗮𝗰𝗸 𝗖𝗹𝗮𝘂𝗱𝗲',
  async run(ctx: PluginCtx) {
    if (ctx.msg?.key?.fromMe || !ctx.body || typeof ctx.body !== 'string') return
    if (ctx.jid === 'status@broadcast' || ctx.jid.endsWith('@newsletter')) return
    if (!isAutoAiEnabled(ctx.jid, ctx.isGroup(ctx.jid))) return

    const text = ctx.body.trim()
    if (!text || text.startsWith(ctx.prefix) || text.length < 2) return

    const group = ctx.isGroup(ctx.jid)
    const hKey = historyKey(ctx.jid, group)
    const senderName = String(ctx.msg.pushName || ctx.sender.split('@')[0] || 'User')
    const userContent = group ? `[${senderName} / ${ctx.sender.split('@')[0]}]: ${text}` : text

    if (!(ctx.msg as any).__autoAiHistoryAppended) {
      appendAutoAiHistory(hKey, { role: 'user', content: userContent })
      ;(ctx.msg as any).__autoAiHistoryAppended = true
    }

    if (inFlight.has(ctx.jid)) {
      pendingContext.set(ctx.jid, ctx)
      return
    }

    if (!hasAutoAiProvider(ctx)) {
      const last = lastConfigWarning.get(ctx.jid) || 0
      if (Date.now() - last > 60 * 60 * 1000) {
        lastConfigWarning.set(ctx.jid, Date.now())
        await ctx.reply(ctx.sock, ctx.jid, '> 🤖 ᴇʟʏɴɴ ᴀɪ ᴀᴋᴛɪꜰ, ᴛᴇᴛᴀᴘɪ `config.autoAi` ʙᴇʟᴜᴍ ᴅɪᴀᴛᴜʀ ᴅɪ `settings/settings-api.js`.', ctx.msg)
      }
      return
    }

    inFlight.add(ctx.jid)
    try {
      const history = getAutoAiHistory(hKey)
      const commands = safeCommands(group)
      const commandNames = commands.map(item => item.command)
      const settings = getAutoAiSettings()
      const result = await askAutoAi(buildPrompt(settings.systemPrompt, history, commands), {
        apiKey: autoAiKey(ctx),
        apiBase: ctx.config?.autoAi?.apiBase,
        model: ctx.config?.autoAi?.model || 'gpt-5-mini',
        temperature: ctx.config?.autoAi?.temperature,
        maxTokens: ctx.config?.autoAi?.maxTokens,
        timeoutMs: ctx.config?.autoAi?.timeoutMs,
        fallbackUrl: ctx.config?.autoAi?.fallbackUrl,
        fallbackTimeoutMs: ctx.config?.autoAi?.fallbackTimeoutMs
      })

      const directive = parseDirective(result.text)
      if (directive) {
        if (!commandNames.includes(directive.command)) throw new Error('AutoAI meminta command di luar allowlist')
        const args = directive.arguments ? directive.arguments.split(/\s+/) : []
        appendAutoAiHistory(hKey, { role: 'assistant', content: `[tool:${directive.command}] ${directive.arguments}` })
        const reactLoading = async () => { try { await ctx.sock.sendMessage(ctx.jid, { react: { text: '⏳', key: ctx.msg.key } }) } catch {} }
        const reactDone = async () => { try { await ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }) } catch {} }
        await runPlugin(directive.command, {
          ...ctx,
          cmd: directive.command,
          text: directive.arguments,
          args,
          fakeEventCombo: ctx.msg,
          reactLoading,
          reactDone
        })
        ;(ctx.msg as any).__automodHandled = true
        return
      }

      const content = result.text.trim()
      appendAutoAiHistory(hKey, { role: 'assistant', content })
      await sendAiAnswerCard(ctx, content, result.fallback)
      ;(ctx.msg as any).__automodHandled = true
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `> 🤖 ᴇʟʏɴɴ ᴀɪ ɢᴀɢᴀʟ ᴍᴇᴍᴘʀᴏꜱᴇꜱ ᴘᴇꜱᴀɴ: ${detail}`, ctx.msg)
      ;(ctx.msg as any).__automodHandled = true
    } finally {
      inFlight.delete(ctx.jid)
      const pending = pendingContext.get(ctx.jid)
      if (pending) {
        pendingContext.delete(ctx.jid)
        queueMicrotask(() => Promise.resolve(plugin.run?.(pending)).catch(error => console.error('[AUTOAI QUEUE]', error)))
      }
    }
  }
}

export default plugin
