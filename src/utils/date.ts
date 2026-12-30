export const DAY = 24 * 60 * 60 * 1000
/** 近似一个月（30 天），用于「发布多久算过时」这类粗略阈值 */
export const MONTH = 30 * DAY

const fullDateFormatter = new Intl.DateTimeFormat('zh-cn', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const monthDayFormatter = new Intl.DateTimeFormat('zh-cn', {
  month: '2-digit',
  day: '2-digit',
})

/** 日期 + 时分，用于需要精确到分钟的场景（如赞助时间） */
const dateTimeFormatter = new Intl.DateTimeFormat('zh-cn', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function toDate(value: Date | string | number): Date {
  return value instanceof Date
    ? value
    : new Date(value)
}

export function formatDate(date: Date | string | number): string {
  return fullDateFormatter.format(toDate(date))
}

export function formatMonthDay(date: Date | string | number): string {
  return monthDayFormatter.format(toDate(date))
}

export function formatDateTime(date: Date | string | number): string {
  return dateTimeFormatter.format(toDate(date))
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
