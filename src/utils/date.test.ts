import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, formatDuration, formatLongDuration, formatMonthDay } from './date'

describe('formatDate', () => {
  it('dateInput_returnsZeroPaddedZhCnDate', () => {
    expect(formatDate(new Date(2024, 0, 5))).toBe('2024/01/05')
  })

  it('isoStringInput_returnsSameAsDateInput', () => {
    expect(formatDate('2024-01-05T00:00:00.000Z'))
      .toBe(formatDate(new Date('2024-01-05T00:00:00.000Z')))
  })
})

describe('formatMonthDay', () => {
  it('dateInput_omitsYear', () => {
    expect(formatMonthDay(new Date(2024, 11, 31))).toBe('12/31')
  })
})

describe('formatDateTime', () => {
  it('isoString_rendersDateAndTimeWithoutRawT', () => {
    const text = formatDateTime('2024-01-14T10:07')

    expect(text).toContain('2024')
    expect(text).toContain('10:07')
    expect(text).not.toContain('T')
  })
})

describe('formatDuration', () => {
  it('milliseconds_returnsMinutesAndPaddedSeconds', () => {
    expect(formatDuration(3 * 60 * 1000 + 7000)).toBe('3:07')
    expect(formatDuration(1000)).toBe('0:01')
  })
})

describe('formatLongDuration', () => {
  it('underOneMinute_returnsSeconds', () => {
    expect(formatLongDuration(42 * 1000)).toBe('42 秒')
    expect(formatLongDuration(0)).toBe('0 秒')
  })

  it('underOneHour_returnsMinutes', () => {
    expect(formatLongDuration(12 * 60 * 1000)).toBe('12 分钟')
  })

  it('overOneHour_returnsHoursAndMinutes', () => {
    expect(formatLongDuration((3 * 60 + 25) * 60 * 1000)).toBe('3 小时 25 分')
    expect(formatLongDuration(2 * 60 * 60 * 1000)).toBe('2 小时')
  })
})
