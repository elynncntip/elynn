//---------------------[ PLUGIN: DOWNLOAD / XNXX ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import * as cheerio from 'cheerio'

class Xnxx {
  private readonly proxy = 'https://uncors.netlify.app/?destination='

  private proxied(url: string): string {
    return `${this.proxy}${encodeURIComponent(url)}`
  }

  private unwrapHtml(data: any): string {
    if (typeof data === 'string') return data
    if (typeof data?.contents === 'string') return data.contents
    if (typeof data?.data === 'string') return data.data
    return String(data || '')
  }

  private async getHtml(url: string, axios: any): Promise<string> {
    const response = await axios.get(this.proxied(url), {
      timeout: 25000,
      headers: {
        'user-agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36',
        accept: 'text/html,application/xhtml+xml'
      }
    })
    const html = this.unwrapHtml(response.data)
    if (!html || !/<html|<div|html5player/i.test(html)) {
      throw new Error('Response halaman tidak valid atau diblokir oleh sumber.')
    }
    return html
  }

  public async search(query: string, page: number, axios: any) {
    const normalizedQuery = encodeURIComponent(query.trim()).replace(/%20/g, '+')
    const html = await this.getHtml(`https://www.xnxx.com/search/${normalizedQuery}/${Math.max(1, page)}`, axios)
    const $ = cheerio.load(html)
    const results: Array<{
      id: string
      title: string
      duration: string
      views: string
      url: string | null
    }> = []

    $('div[id*="video_"]').each((_: any, el: any) => {
      const link = $(el).find('.thumb-under p:first-of-type a, .thumb-inside .thumb a').first()
      const href = link.attr('href') || $(el).find('.thumb-inside a').first().attr('href') || ''
      const title = link.attr('title') || link.text().trim() || $(el).find('.thumb-under').text().trim()
      const metadata = $(el).find('p.metadata').text().replace(/\s+/g, ' ').trim()
      const duration = metadata.match(/\b\d{1,2}:\d{2}\b/)?.[0] || '-'
      const views = metadata.replace(duration, '').trim() || '-'

      if (!href || !title) return
      results.push({
        id: String($(el).attr('data-id') || ''),
        title,
        duration,
        views,
        url: href.startsWith('http') ? href : `https://www.xnxx.com${href}`
      })
    })

    return results
  }

  public async detail(url: string, axios: any) {
    const html = await this.getHtml(url, axios)
    const $ = cheerio.load(html)
    const scriptContent = $('script')
      .toArray()
      .map((node: any) => $(node).html() || '')
      .find((script: string) => script.includes('html5player.setVideo')) || ''

    const extract = (regex: RegExp): string | null => {
      const value = scriptContent.match(regex)?.[1]
      return value ? value.replace(/\\\//g, '/').replace(/\\u0026/g, '&') : null
    }

    return {
      title:
        extract(/html5player\.setVideoTitle\(['"](.*?)['"]\)/) ||
        $('meta[property="og:title"]').attr('content') ||
        $('title').text().trim() ||
        'XNXX Video',
      low: extract(/html5player\.setVideoUrlLow\(['"](.*?)['"]\)/),
      high:
        extract(/html5player\.setVideoUrlHigh\(['"](.*?)['"]\)/) ||
        extract(/html5player\.setVideoHLS\(['"](.*?)['"]\)/)
    }
  }
}

const plugin: PluginDef = {
  command: 'xnxx',
  aliases: ['xnxxsearch', 'xnxxdl'],
  description: '𝗠𝗲𝗻𝗰𝗮𝗿𝗶 𝗸𝗼𝗻𝘁𝗲𝗻 𝗺𝗲𝗱𝗶𝗮 𝗱𝗲𝘄𝗮𝘀𝗮 𝗱𝗮𝗻 𝗺𝗲𝗻𝗴𝗶𝗿𝗶𝗺 𝘃𝗶𝗱𝗲𝗼 𝗽𝗲𝗿𝘁𝗮𝗺𝗮 𝘆𝗮𝗻𝗴 𝗱𝗶𝘁𝗲𝗺𝘂𝗸𝗮𝗻',
  emoji: '🔞',
  category: 'search',
  categoryLabel: '𝗦𝗘𝗔𝗥𝗖𝗛',
  categoryEmoji: '🔍',

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, reactLoading, reactDone, axios, config } = ctx

    if (!text.trim()) {
      return reply(sock, jid, `ꜰᴏʀᴍᴀᴛ: \`${ctx.prefix}xnxx kata kunci\` ᴀᴛᴀᴜ ᴋɪʀɪᴍ ᴜʀʟ xɴxx.`, msg)
    }

    await reactLoading()
    try {
      const engine = new Xnxx()
      let detailUrl = text.trim()
      let searchMeta: { duration?: string; views?: string } = {}

      if (!/xnxx\.com\//i.test(detailUrl)) {
        const results = await engine.search(detailUrl, 1, axios)
        const first = results[0]
        if (!first?.url) return reply(sock, jid, 'ᴠɪᴅᴇᴏ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', msg)
        detailUrl = first.url
        searchMeta = first
      }

      const streamData = await engine.detail(detailUrl, axios)
      const targetUrl = streamData.high || streamData.low
      if (!targetUrl) {
        return reply(sock, jid, 'ꜱᴜᴍʙᴇʀ ᴠɪᴅᴇᴏ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ꜱɪᴛᴜꜱ ꜱᴇᴅᴀɴɢ ᴍᴇᴍʙʟᴏᴋɪʀ ꜱᴄʀᴀᴘᴇʀ.', msg)
      }

      const caption = [
        '🔞 *XNXX RESULT*',
        '',
        `Judul: *${String(streamData.title || 'Tanpa judul').slice(0, 180)}*`,
        searchMeta.duration ? `Durasi: ${searchMeta.duration}` : null,
        searchMeta.views ? `Views: ${searchMeta.views}` : null,
        '',
        'Media berhasil diproses.'
      ].filter(Boolean).join('\n')

      await sock.sendMessage(
        jid,
        {
          video: { url: targetUrl },
          caption,
          mimetype: 'video/mp4',
          contextInfo: {
            isForwarded: true,
            forwardingScore: 1,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          }
        },
        { quoted: ctx.fakeEventCombo || msg }
      )
    } catch (err: any) {
      await reply(sock, jid, `xɴxx ɢᴀɢᴀʟ ᴅɪᴘʀᴏꜱᴇꜱ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
