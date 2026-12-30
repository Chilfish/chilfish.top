export interface CoverTone {
  /** 主色，可直接作为 CSS 颜色 */
  tone: string
  /** 主色上的文字色 */
  ink: string
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min)
    return [0, 0, l]

  const d = max - min
  const s = l > 0.5
    ? d / (2 - max - min)
    : d / (max + min)
  let h: number
  if (max === r) {
    h = (g - b) / d + (g < b
      ? 6
      : 0)
  }
  else if (max === g) {
    h = (b - r) / d + 2
  }
  else {
    h = (r - g) / d + 4
  }
  return [h * 60, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h /= 360
  const hueToRgb = (p: number, q: number, t: number) => {
    if (t < 0)
      t += 1
    if (t > 1)
      t -= 1
    if (t < 1 / 6)
      return p + (q - p) * 6 * t
    if (t < 1 / 2)
      return q
    if (t < 2 / 3)
      return p + (q - p) * (2 / 3 - t) * 6
    return p
  }

  if (s === 0) {
    const value = l * 255
    return [value, value, value]
  }

  const q = l < 0.5
    ? l * (1 + s)
    : l + s - l * s
  const p = 2 * l - q
  return [
    hueToRgb(p, q, h + 1 / 3) * 255,
    hueToRgb(p, q, h) * 255,
    hueToRgb(p, q, h - 1 / 3) * 255,
  ]
}

/** 从图片取主色：按色相分桶加权，忽略过亮 / 过暗的像素 */
export function extractTone(image: CanvasImageSource): CoverTone | null {
  const size = 24
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx)
    return null

  try {
    ctx.drawImage(image, 0, 0, size, size)
  }
  catch {
    return null
  }
  const { data } = ctx.getImageData(0, 0, size, size)
  const buckets = Array.from({ length: 12 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }))
  const fallback = { weight: 0, r: 0, g: 0, b: 0 }

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128)
      continue

    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const [h, s, l] = rgbToHsl(r, g, b)
    if (l > 0.94 || l < 0.06)
      continue

    const weight = Math.max(0.05, s) * (1 - Math.abs(l - 0.5) * 1.2)
    fallback.weight += weight
    fallback.r += r * weight
    fallback.g += g * weight
    fallback.b += b * weight

    if (s > 0.16) {
      const bucket = buckets[Math.floor(h / 30) % 12]
      bucket.weight += weight
      bucket.r += r * weight
      bucket.g += g * weight
      bucket.b += b * weight
    }
  }

  let source = fallback
  for (const bucket of buckets) {
    if (bucket.weight > source.weight)
      source = bucket
  }
  if (source.weight <= 0)
    return null

  const r = source.r / source.weight
  const g = source.g / source.weight
  const b = source.b / source.weight
  let [h, s, l] = rgbToHsl(r, g, b)
  s = Math.min(0.85, Math.max(0.55, s * 1.15))
  l = Math.min(0.58, Math.max(0.42, l))
  const [rr, gg, bb] = hslToRgb(h, s, l)
  const brightness = 0.299 * rr + 0.587 * gg + 0.114 * bb
  return {
    tone: `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`,
    ink: brightness > 150
      ? 'var(--color-neutral-950)'
      : 'var(--color-white)',
  }
}

export function applyTone(target: HTMLElement | null, tone: CoverTone | null) {
  if (!target || !tone)
    return
  target.style.setProperty('--tone', tone.tone)
  target.style.setProperty('--tone-ink', tone.ink)
}

/** 给页面里所有 [data-tone-source] 封面取色，写到最近的 [data-tone] 与页面级 [data-tone-page] */
export function initMusicTones() {
  const page = document.querySelector<HTMLElement>('[data-tone-page]')
  document.querySelectorAll<HTMLImageElement>('img[data-tone-source]').forEach((img) => {
    if (img.dataset.toneReady === 'true')
      return

    const run = () => {
      img.dataset.toneReady = 'true'
      const tone = extractTone(img)
      if (!tone)
        return
      applyTone(img.closest<HTMLElement>('[data-tone]'), tone)
      if (img.dataset.toneSource === 'hero') {
        applyTone(page, tone)
        applyTone(document.documentElement, tone)
      }
    }

    if (img.complete && img.naturalWidth > 0)
      run()
    else
      img.addEventListener('load', run, { once: true })
  })
}
