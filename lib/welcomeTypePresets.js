//---------------------[ LIB: WELCOME TYPE PRESETS ] -----------------------\\

export const WELCOME_TYPES = Object.freeze([
  {
    id: 'v1',
    number: 1,
    name: '𝗡𝗘𝗢𝗡 𝗖𝗔𝗡𝗩𝗔𝗦',
    eventMode: 'image-caption',
    summary: 'Canvas utama + caption clean dan sinkron.'
  },
  {
    id: 'v2',
    number: 2,
    name: '𝗕𝗨𝗧𝗧𝗢𝗡 𝗣𝗔𝗡𝗘𝗟',
    eventMode: 'buttonv2',
    summary: 'Panel interaktif dengan thumbnail canvas dan tombol cepat.'
  },
  {
    id: 'v3',
    number: 3,
    name: '𝗜𝗡𝗧𝗥𝗢 𝗙𝗢𝗥𝗠𝗔𝗧',
    eventMode: 'image-caption',
    summary: 'Welcome dengan template perkenalan nama, kelas, gender, dan askot.'
  },
  {
    id: 'v4',
    number: 4,
    name: '𝗦𝗜𝗠𝗣𝗟𝗘 𝗗𝗔𝗥𝗞',
    eventMode: 'image-caption',
    summary: 'Format singkat, padat, tanpa tombol, cocok untuk grup ramai.'
  },
  {
    id: 'v5',
    number: 5,
    name: '𝗣𝗥𝗘𝗠𝗜𝗨𝗠 𝗘𝗩𝗘𝗡𝗧',
    eventMode: 'image-caption',
    summary: 'Layout premium dengan info lebih lengkap dan bahasa lebih elegan.'
  }
])

export function getWelcomeTypePreset(type) {
  return WELCOME_TYPES.find(item => item.id === String(type || '').toLowerCase()) || WELCOME_TYPES[0]
}

function esc(text) {
  return String(text || '').trim() || '-'
}

export function buildWelcomeEventText(kind, type, data = {}) {
  const preset = getWelcomeTypePreset(type)
  const user = `@${esc(data.username)}`
  const group = esc(data.groupName)
  const total = Number(data.totalMember) || 0
  const count = Number(data.eventCount) || 1
  const users = Array.isArray(data.usernames) && data.usernames.length
    ? data.usernames.map(x => `@${esc(x)}`).join(', ')
    : user
  const title = kind === 'welcome' ? 'WELCOME' : 'GOODBYE'
  const action = kind === 'welcome' ? 'member baru masuk' : 'member keluar'

  const variants = {
    v1: kind === 'welcome'
      ? `✦ ${title} TO GROUP\n\n╭─〔 𝗜𝗡𝗙𝗢 𝗠𝗘𝗠𝗕𝗘𝗥 〕\n│ • 𝗡𝗮𝗺𝗮 : ${user}\n│ • 𝗚𝗿𝘂𝗽 : ${group}\n│ • 𝗠𝗲𝗺𝗯𝗲𝗿 𝗞𝗲 : ${total}\n╰─⬣\n\nSelamat datang di grup ini. Silakan baca deskripsi grup dan sesuaikan diri dengan aturan yang berlaku.\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
      : `✦ ${title}\n\n╭─〔 𝗜𝗡𝗙𝗢 𝗠𝗘𝗠𝗕𝗘𝗥 〕\n│ • 𝗡𝗮𝗺𝗮 : ${user}\n│ • 𝗚𝗿𝘂𝗽 : ${group}\n│ • 𝗦𝘁𝗮𝘁𝘂𝘀 : Telah keluar dari grup\n│ • 𝗦𝗶𝘀𝗮 𝗠𝗲𝗺𝗯𝗲𝗿 : ${total}\n╰─⬣\n\nTerima kasih sudah pernah menjadi bagian dari grup ini.\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`,

    v2: kind === 'welcome'
      ? `𝗪𝗘𝗟𝗖𝗢𝗠𝗘 𝗣𝗔𝗡𝗘𝗟\n\nNama: ${user}\nGrup: ${group}\nPosisi member: #${total}\n\nBot akan menampilkan canvas dengan tombol cepat. Tekan tombol jika ingin melihat pilihan welcome type.`
      : `𝗚𝗢𝗢𝗗𝗕𝗬𝗘 𝗣𝗔𝗡𝗘𝗟\n\nNama: ${user}\nGrup: ${group}\nSisa member: ${total}\n\nBot akan menampilkan panel perpisahan interaktif dengan thumbnail canvas.`,

    v3: kind === 'welcome'
      ? `✦ 𝗦𝗘𝗟𝗔𝗠𝗔𝗧 𝗗𝗔𝗧𝗔𝗡𝗚\n\nMember baru terdeteksi: ${user}\nGrup: ${group}\nMember ke: ${total}\n\nSilakan perkenalkan diri dengan format berikut:\n• Nama:\n• Kelas:\n• Gender:\n• Askot / Domisili:\n• Hobi / Minat:\n\nSemoga betah dan aktif di grup ini.\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
      : `✦ 𝗦𝗘𝗦𝗜 𝗣𝗘𝗥𝗣𝗜𝗦𝗔𝗛𝗔𝗡\n\nMember: ${user}\nGrup: ${group}\nSisa member: ${total}\n\nSemoga semua urusan dilancarkan. Pintu grup tetap terbuka jika suatu saat ingin kembali.\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`,

    v4: kind === 'welcome'
      ? `WELCOME\n${user} baru saja masuk ke ${group}.\nTotal member sekarang: ${total}.`
      : `GOODBYE\n${user} telah keluar dari ${group}.\nSisa member sekarang: ${total}.`,

    v5: kind === 'welcome'
      ? `✦ 𝗣𝗥𝗘𝗠𝗜𝗨𝗠 𝗚𝗥𝗢𝗨𝗣 𝗘𝗩𝗘𝗡𝗧\n\nStatus: ${action}\nPengguna: ${count > 1 ? users : user}\nGrup: ${group}\nTotal member: ${total}\nMode welcome: ${preset.name}\n\nMohon sambut dengan baik dan arahkan member baru ke peraturan grup, list penting, dan menu bot yang tersedia.\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
      : `✦ 𝗣𝗥𝗘𝗠𝗜𝗨𝗠 𝗚𝗥𝗢𝗨𝗣 𝗘𝗩𝗘𝗡𝗧\n\nStatus: ${action}\nPengguna: ${count > 1 ? users : user}\nGrup: ${group}\nSisa member: ${total}\nMode welcome: ${preset.name}\n\nTerima kasih atas waktunya di grup ini. Semoga tetap sehat dan sukses selalu.\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
  }

  return variants[preset.id] || variants.v1
}
