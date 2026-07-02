//---------------------[ PLUGIN: AI / NOVA ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import crypto from 'crypto'

function extractIE(text: string, { extract = true, hyperlink = true, citation = true, latex = true } = {}) {
  if (!extract) return { text, ie: [], inline_entities: [] }

  const createIE = (type: string, ie: any) => {
    if (type == 'hyperlink') {
      return {
        key: ie.key,
        metadata: {
          display_name: ie.text,
          is_trusted: ie.is_trusted,
          url: ie.url,
          __typename: 'GenAIInlineLinkItem',
        },
      }
    }
    if (type == 'citation') {
      return {
        key: ie.key,
        metadata: {
          reference_id: ie.reference_id,
          reference_url: ie.url,
          reference_title: ie.url,
          reference_display_name: ie.url,
          sources: [],
          __typename: 'GenAISearchCitationItem',
        },
      }
    }
    if (type == 'latex') {
      return {
        key: ie.key,
        metadata: {
          latex_expression: ie.text,
          latex_image: { url: ie.url, width: Number(ie.width) || 100, height: Number(ie.height) || 100 },
          font_height: Number(ie.font_height) || 83.333333333333,
          padding: Number(ie.padding) || 15,
          __typename: 'GenAILatexItem',
        },
      }
    }
  }

  let ie: any[] = []
  let inline_entities: any[] = []
  let result = ''
  let last = 0
  let citation_index = 1
  let hyperlink_index = 0
  let latex_index = 0
  let stack: number[] = []

  for (let i = 0; i < text.length; i++) {
    if (text[i] == '[' && text[i - 1] != '\\') {
      stack.push(i)
    } else if (text[i] == ']' && (text[i + 1] == '(' || text[i + 1] == '<')) {
      let start = stack.pop()
      if (start == null) continue

      let open = text[i + 1]
      let close = open == '(' ? ')' : '>'
      let type = open == '(' ? 'link' : 'latex'
      let end = i + 2
      let depth = 1

      while (end < text.length && depth) {
        if (text[end] == open && text[end - 1] != '\\') depth++
        else if (text[end] == close && text[end - 1] != '\\') depth--
        end++
      }

      if (depth) continue

      let raw = text.slice(start + 1, i).trim()
      let url = text.slice(i + 2, end - 1).trim()
      let key, tag, data

      if (type == 'latex') {
        if (!latex) continue
        let [txt = '', width = null, height = null, font_height = null, padding = null] = raw.split('|')
        key = `NIXEL_LATEX_${latex_index++}`
        tag = `{{${key}}}${txt || 'image'}{{/${key}}}`
        data = { type: 'latex', ie: { key, text: txt, url, width, height, font_height, padding } }
      } else if (raw) {
        if (!hyperlink) continue
        const trusted = !url.startsWith('!')
        if (!trusted) url = url.slice(1)
        key = `NIXEL_HYPERLINK_${hyperlink_index++}`
        tag = `{{${key}}}${url}{{/${key}}}`
        data = { type: 'hyperlink', ie: { key, text: raw, url, is_trusted: trusted } }
      } else {
        if (!citation) continue
        key = `NIXEL_CITATION_${citation_index - 1}`
        tag = `{{${key}}}${url}{{/${key}}}`
        data = { type: 'citation', ie: { reference_id: citation_index++, key, text: '', url } }
      }

      result += text.slice(last, start) + tag
      last = end
      ie.push(data)

      const entity = createIE(data.type, data.ie)
      if (entity) inline_entities.push(entity)
      i = end - 1
    }
  }

  result += text.slice(last)
  return { text: result, ie, inline_entities }
}

async function waitAllPromises(input: any): Promise<any> {
  const isPromise = (v: any) => v && typeof v.then === 'function'
  const isObject = (v: any) => v && typeof v === 'object'

  const deep = async (v: any): Promise<any> => {
    if (isPromise(v)) return deep(await v)
    if (Array.isArray(v)) return Promise.all(v.map(deep))
    if (isObject(v)) {
      const entries = await Promise.all(Object.entries(v).map(async ([k, val]) => [k, await deep(val)]))
      return Object.fromEntries(entries)
    }
    return v
  }
  return deep(await input)
}

class AIRich {
  private client: any
  private _title: string = ''
  private _submessages: any[] = []
  private _sections: any[] = []
  private _contextInfo: any = {}

  constructor(client: any) {
    if (!client) throw new Error('Socket is required')
    this.client = client
  }

  setTitle(title: string) {
    this._title = title
    return this
  }

  addText(text: string, { hyperlink = true, citation = true, latex = true } = {}) {
    const { text: extractedText, inline_entities } = extractIE(text, { hyperlink, citation, latex })
    this._submessages.push({ messageType: 2, messageText: extractedText })
    this._sections.push(
      AIRich.newLayout('Single', {
        text: extractedText,
        ...(inline_entities.length && { inline_entities }),
        __typename: 'GenAIMarkdownTextUXPrimitive',
      })
    )
    return this
  }

  addCode(language: string, code: string) {
    const meta = AIRich.tokenizer(code, language)
    this._submessages.push({
      messageType: 5,
      codeMetadata: { codeLanguage: language, codeBlocks: meta.codeBlock },
    })
    this._sections.push(
      AIRich.newLayout('Single', {
        language,
        code_blocks: meta.unified_codeBlock,
        __typename: 'GenAICodeUXPrimitive',
      })
    )
    return this
  }

  addTable(table: any[], { hyperlink = true, citation = true, latex = true } = {}) {
    const meta = AIRich.toTableMetadata(table, { hyperlink, citation, latex })
    this._submessages.push({
      messageType: 4,
      tableMetadata: { title: meta.title, rows: meta.rows },
    })
    this._sections.push(
      AIRich.newLayout('Single', {
        rows: meta.unified_rows,
        __typename: 'GenATableUXPrimitive',
      })
    )
    return this
  }

  async build({ forwarded = true, quoted, quotedParticipant, ...options }: any = {}) {
    const forward = forwarded ? { forwardingScore: 1, isForwarded: true, forwardedAiBotMessageInfo: { botJid: '0@bot' }, forwardOrigin: 4 } : {}
    const qObj = quoted ? { stanzaId: quoted?.key?.id || quoted?.id, participant: quotedParticipant || quoted?.key?.participant || quoted?.key?.remoteJid, quotedType: 0, quotedMessage: typeof quoted === 'object' && quoted !== null ? (quoted.message ?? quoted) : undefined } : {}
    const sections = [...(await waitAllPromises(this._sections))]

    return {
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2,
        botMetadata: { messageDisclaimerText: this._title, richResponseSourcesMetadata: { sources: [] } },
      },
      botForwardedMessage: {
        message: {
          richResponseMessage: {
            messageType: 1,
            submessages: await waitAllPromises(this._submessages),
            unifiedResponse: { data: Buffer.from(JSON.stringify({ response_id: crypto.randomUUID(), sections })).toString('base64') },
            contextInfo: { ...forward, ...qObj, ...this._contextInfo, ...options?.contextInfo },
          },
        },
      },
    }
  }

  async send(jid: string, options: any = {}) {
    const msg = await this.build(options)
    return await this.client.relayMessage(jid, msg, { messageId: 'ELYNN' + crypto.randomBytes(8).toString('hex').toUpperCase() })
  }

  static tokenizer(code: string, lang = 'javascript') {
    return {
      codeBlock: [{ codeContent: code, highlightType: 0 }],
      unified_codeBlock: [{ content: code, type: 'DEFAULT' }],
    }
  }

  static toTableMetadata(arr: any[], { hyperlink = true, citation = true, latex = true } = {}) {
    const [header, ...rows] = arr
    const maxLen = Math.max(header.length, ...rows.map((r) => r.length))
    const normalize = (r: any[]) => [...r, ...Array(maxLen - r.length).fill('')]

    const unified_rows = [
      { is_header: true, cells: normalize(header) },
      ...rows.map((r) => ({ is_header: false, cells: normalize(r) })),
    ].map((row) => {
      const markdown_cells = row.cells.map((cell) => {
        const extracted = extractIE(cell, { hyperlink, citation, latex })
        return { text: extracted.text, ...(extracted.inline_entities.length ? { inline_entities: extracted.inline_entities } : {}) }
      })
      return { ...row, ...(markdown_cells.some((c) => c.inline_entities?.length) ? { markdown_cells } : {}) }
    })

    const rowsMeta = unified_rows.map((r) => ({ items: r.cells, ...(r.is_header ? { isHeading: true } : {}) }))
    return { title: '', rows: rowsMeta, unified_rows }
  }

  static newLayout(name: string, data: any, extra = {}) {
    return { ...extra, view_model: { [Array.isArray(data) ? 'primitives' : 'primitive']: data, __typename: `GenAI${name}LayoutViewModel` } }
  }
}

async function chatNovacore(prompt: string, axios: any) {
  try {
    const { data } = await axios.post(
      "https://chat.novaqore.ai/api/chat",
      { messages: [{ role: "user", content: prompt }] },
      { headers: { "Content-Type": "application/json" } }
    )
    return data.trim()
  } catch (err: any) {
    throw new Error(err.response?.data?.message || err.message)
  }
}

function processWithAIRich(rich: AIRich, text: string) {
  const lines = text.split('\n')
  let currentType = 'text'
  let buffer: string[] = []
  let codeLang = ''

  const flush = () => {
    if (buffer.length === 0) return

    if (currentType === 'text') {
      const content = buffer.join('\n').trim()
      if (content) rich.addText(content)
    } else if (currentType === 'code') {
      const codeContent = buffer.join('\n')
      rich.addCode(codeLang || 'plaintext', codeContent)
    } else if (currentType === 'table') {
      const tableData = buffer
        .filter(line => line.includes('|') && !line.includes('---') && !line.includes(':-'))
        .map(line => line.split('|').map(cell => cell.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1))

      if (tableData.length > 0) rich.addTable(tableData)
    }
    buffer = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    if (line.trim().startsWith('```')) {
      if (currentType === 'code') {
        flush()
        currentType = 'text'
      } else {
        flush()
        currentType = 'code'
        codeLang = line.trim().substring(3).trim()
      }
      continue
    }

    if (currentType === 'code') {
      buffer.push(line)
      continue
    }

    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      if (currentType !== 'table') {
        flush()
        currentType = 'table'
      }
      buffer.push(line)
    } else {
      if (currentType === 'table') {
        flush()
        currentType = 'text'
      }
      buffer.push(line)
    }
  }
  flush()
}

const plugin: PluginDef = {
  command: 'novacore',
  aliases: ['novaqore', 'novacoreai'],
  description: '𝗕𝗲𝗿𝘁𝗮𝗻𝘆𝗮 𝗺𝗮𝘀𝗮𝗹𝗮𝗵 𝗹𝗼𝗴𝗶𝗸𝗮, 𝗸𝗼𝗱𝗶𝗻𝗴, 𝗮𝘁𝗮𝘂 𝗽𝗲𝗻𝗴𝗲𝘁𝗮𝗵𝘂𝗮𝗻 𝘂𝗺𝘂𝗺 𝗱𝗲𝗻𝗴𝗮𝗻 𝗱𝘂𝗸𝘂𝗻𝗴𝗮𝗻 𝗳𝗼𝗿𝗺𝗮𝘁 𝗸𝗮𝘆𝗮 (𝗥𝗶𝗰𝗵 𝗨𝗜)',
  emoji: '⚡',
  category: 'ai',
  categoryLabel: '𝗔𝗜',
  categoryEmoji: '🧠',
  isOwner: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  isBotAdmin: false,
  needsQuoted: false,
  cooldown: 0,
  onAllMessages: false,

  async run({ sock, jid, msg, text, reply, reactLoading, reactDone, axios, config }: PluginCtx) {
    if (!text) {
      return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\nᴄᴏɴᴛᴏʜ: `.novacore perbedaan kadak dan kadal`', msg)
    }

    await reactLoading()
    try {
      const responseText = await chatNovacore(text, axios)
      const rich = new AIRich(sock)

      rich.setTitle('> 乂 *𝗡𝗢𝗩𝗔𝗖𝗢𝗥𝗘 𝗔𝗜*')

      const captionHeader = `> 乂 *ɴᴏᴠᴀᴄᴏʀᴇ ᴀɪ ᴄʜᴀᴛ*\n\n` +
                            `• *ǫᴜᴇʀʏ:* _${text}_\n\n` +
                            `*ʀᴇꜱᴘᴏɴꜱ:*`

      rich.addText(captionHeader)
      processWithAIRich(rich, responseText)

      const rahasiaPesanPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))

      const kutipanPalsuInteraktifLiveLocation = {
        key: {
          fromMe: false,
          participant: '0@s.whatsapp.net',
          remoteJid: jid,
          id: 'ELYNN_NOVACORE_CORE_' + process.hrtime.bigint().toString(36).toUpperCase()
        },
        message: {
          messageContextInfo: {
            messageSecret: rahasiaPesanPalsuBuffer,
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          },
          liveLocationMessage: {
            degreesLatitude: -7.275443,
            degreesLongitude: 112.798835,
            accuracyInMeters: 100,
            caption: `⚡ 𝙉𝙊𝙑𝘼𝘾𝙊𝙍𝙀 𝘼𝙄: 𝙇𝙊𝙂𝙄𝘾𝘼𝙇 𝙎𝙀𝙍𝙑𝙀𝙍 𝘼𝘾𝙏𝙄𝙑𝙀`,
            sequenceNumber: 1,
            timeOffset: 0,
            jpegThumbnail: Buffer.alloc(0)
          }
        }
      }

      await rich.send(jid, {
        forwarded: true,
        quoted: kutipanPalsuInteraktifLiveLocation,
        contextInfo: {
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        }
      })

    } catch (err: any) {
      await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message || err}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
