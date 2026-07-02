//---------------------[ LIB: FORMAT / RICHTEXT ] -----------------------\\

function inlineMdToWa(text) {

  const boldStash = []
  let out = text
    .replace(/\*\*(.+?)\*\*/g, (m, inner) => {
      boldStash.push(inner)
      return `\u0000${boldStash.length - 1}\u0000`
    })
    .replace(/__(.+?)__/g, (m, inner) => {
      boldStash.push(inner)
      return `\u0000${boldStash.length - 1}\u0000`
    })

  out = out

    .replace(/~~(.+?)~~/g, '~$1~')

    .replace(/`([^`\n]+)`/g, '```$1```')

    .replace(/\*([^*\n]+)\*/g, '_$1_')

  out = out.replace(/\u0000(\d+)\u0000/g, (m, idx) => `*${boldStash[Number(idx)]}*`)

  return out
}

function headingToWa(line) {
  const m = line.match(/^(#{1,6})\s+(.*)$/)
  if (!m) return null
  const text = m[2].trim()
  return `*${text.toUpperCase()}*`
}

function extractMarkdownTable(lines, startIdx) {
  const tableLines = []
  let i = startIdx
  while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
    tableLines.push(lines[i])
    i++
  }
  if (tableLines.length < 2) return null

  const rows = tableLines
    .filter(l => !/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l))
    .map(l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => inlineMdToWa(c.trim())))

  if (rows.length < 2) return null
  return { rows, endIdx: i }
}

function splitCodeBlocks(raw) {
  const blocks = []
  const fenceRegex = /```(\w*)\n?([\s\S]*?)```/g
  let lastIndex = 0
  let match

  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({ type: 'text', content: raw.slice(lastIndex, match.index) })
    }
    blocks.push({ type: 'code', language: match[1] || 'plaintext', content: match[2].replace(/\n$/, '') })
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < raw.length) {
    blocks.push({ type: 'text', content: raw.slice(lastIndex) })
  }
  return blocks.length ? blocks : [{ type: 'text', content: raw }]
}

function formatTextBlock(content) {
  const lines = content.split('\n')
  const out = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      out.push('')
      i++
      continue
    }

    const heading = headingToWa(trimmed)
    if (heading) {
      out.push(heading)
      i++
      continue
    }

    if (/^\s*\|.*\|\s*$/.test(line)) {
      const table = extractMarkdownTable(lines, i)
      if (table) {
        const widths = []
        table.rows.forEach(row => row.forEach((cell, ci) => {
          widths[ci] = Math.max(widths[ci] || 0, cell.length)
        }))
        table.rows.forEach((row, ri) => {
          const rendered = row.map((cell, ci) => cell.padEnd(widths[ci])).join('  |  ')
          out.push(ri === 0 ? `*${rendered}*` : rendered)
          if (ri === 0) out.push('─'.repeat(Math.min(40, rendered.length)))
        })
        i = table.endIdx
        continue
      }
    }

    const numbered = trimmed.match(/^(\d+)[.)]\s+(.*)$/)
    if (numbered) {
      out.push(`${numbered[1]}. ${inlineMdToWa(numbered[2])}`)
      i++
      continue
    }

    const bullet = trimmed.match(/^[-*•]\s+(.*)$/)
    if (bullet) {
      out.push(`• ${inlineMdToWa(bullet[1])}`)
      i++
      continue
    }

    const quote = trimmed.match(/^>\s?(.*)$/)
    if (quote) {
      out.push(`> ${inlineMdToWa(quote[1])}`)
      i++
      continue
    }

    out.push(inlineMdToWa(line))
    i++
  }

  const cleaned = []
  for (const l of out) {
    if (l === '' && cleaned[cleaned.length - 1] === '') continue
    cleaned.push(l)
  }
  return cleaned.join('\n').trim()
}

export function formatGptReplyAsText(raw) {
  if (!raw || typeof raw !== 'string') return ''
  const blocks = splitCodeBlocks(raw)

  return blocks
    .map(block => {
      if (block.type === 'code') {
        return '```' + (block.content || '') + '```'
      }
      return formatTextBlock(block.content)
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function hasRichStructure(raw) {
  if (!raw || typeof raw !== 'string') return false
  const hasCode = /```[\s\S]*?```/.test(raw)
  const lines = raw.split('\n')
  const hasTable = lines.some((l, idx) => /^\s*\|.*\|\s*$/.test(l) && extractMarkdownTable(lines, idx))
  return hasCode || hasTable
}

export function buildGptRichResponse(raw) {
  const submessages = []
  const blocks = splitCodeBlocks(raw)

  for (const block of blocks) {
    if (block.type === 'code') {
      submessages.push({
        code: [{ codeContent: block.content, highlightType: 0 }],
        language: block.language === 'plaintext' ? 'javascript' : block.language
      })
      continue
    }

    const lines = block.content.split('\n')
    let i = 0
    let buffer = []

    const flushBuffer = () => {
      const text = formatTextBlock(buffer.join('\n')).trim()
      if (text) submessages.push({ text })
      buffer = []
    }

    while (i < lines.length) {
      if (/^\s*\|.*\|\s*$/.test(lines[i])) {
        const table = extractMarkdownTable(lines, i)
        if (table) {
          flushBuffer()
          const rows = table.rows.map((items, idx) => ({ isHeading: idx === 0, items }))
          submessages.push({ table: rows })
          i = table.endIdx
          continue
        }
      }
      buffer.push(lines[i])
      i++
    }
    flushBuffer()
  }

  return submessages
}

// Sama seperti buildGptRichResponse, tapi outputnya berupa segmen mentah
// yang langsung kompatibel dengan method AIRich (addText/addCode/addTable)
// dari lib/rich.js — bukan objek ad-hoc yang cuma dipassing manual ke
// sock.sendMessage({ richResponse }), yang bukan tipe konten WA valid.
export function buildRichSegments(raw) {
  if (!raw || typeof raw !== 'string') return []
  const segments = []
  const blocks = splitCodeBlocks(raw)

  for (const block of blocks) {
    if (block.type === 'code') {
      const content = (block.content || '').trim()
      if (content) {
        segments.push({ type: 'code', language: block.language === 'plaintext' ? 'javascript' : block.language, content })
      }
      continue
    }

    const lines = block.content.split('\n')
    let i = 0
    let buffer = []

    const flushBuffer = () => {
      const text = formatTextBlock(buffer.join('\n')).trim()
      if (text) segments.push({ type: 'text', content: text })
      buffer = []
    }

    while (i < lines.length) {
      if (/^\s*\|.*\|\s*$/.test(lines[i])) {
        const table = extractMarkdownTable(lines, i)
        if (table && table.rows.length >= 2) {
          flushBuffer()
          segments.push({ type: 'table', rows: table.rows })
          i = table.endIdx
          continue
        }
      }
      buffer.push(lines[i])
      i++
    }
    flushBuffer()
  }

  return segments
}

export default { formatGptReplyAsText, hasRichStructure, buildGptRichResponse, buildRichSegments }
