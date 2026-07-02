//---------------------[ SETTINGS: HARGA & PAKET ] -----------------------\\

export const storePricing = Object.freeze({
  adminPanelPrice: 25000,
  alightMotionPrice: 15000,
  alightMotionDuration: '1 Tahun',
  digitalOceanUsdRate: 17000,
  vpsMarkupPercent: 25
})

// memory/disk dalam MB dan CPU dalam persen sesuai format Pterodactyl.
export const PANEL_PACKAGES = Object.freeze({
  '1gb':  { label: '1 GB',  price: 2000,  memory: 1024,  disk: 1024,  cpu: 50 },
  '2gb':  { label: '2 GB',  price: 3000,  memory: 2048,  disk: 2048,  cpu: 70 },
  '3gb':  { label: '3 GB',  price: 4000,  memory: 3072,  disk: 3072,  cpu: 90 },
  '4gb':  { label: '4 GB',  price: 5000,  memory: 4096,  disk: 4096,  cpu: 110 },
  '5gb':  { label: '5 GB',  price: 6000,  memory: 5120,  disk: 5120,  cpu: 130 },
  '6gb':  { label: '6 GB',  price: 7000,  memory: 6144,  disk: 6144,  cpu: 150 },
  '7gb':  { label: '7 GB',  price: 8000,  memory: 7168,  disk: 7168,  cpu: 170 },
  '8gb':  { label: '8 GB',  price: 9000,  memory: 8192,  disk: 8192,  cpu: 190 },
  '9gb':  { label: '9 GB',  price: 10000, memory: 9216,  disk: 9216,  cpu: 210 },
  '10gb': { label: '10 GB', price: 11000, memory: 10240, disk: 10240, cpu: 230 },
  'unli': { label: 'Unlimited', price: 15000, memory: 0, disk: 0, cpu: 0 }
})

export function getPanelPackage(key) {
  const normalized = String(key || '').trim().toLowerCase()
  const item = PANEL_PACKAGES[normalized]
  return item ? { key: normalized, ...item } : null
}

export default {
  storePricing,
  PANEL_PACKAGES,
  getPanelPackage
}
