import { describe, expect, it } from 'vitest'
import { formatDate, formatMonthDay } from './date'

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
