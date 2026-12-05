import { describe, expect, it } from 'vitest'
import { formatMessageTime, scaleChartValues, truncatePayloadPreview } from './messageUtils'

describe('message view helpers', () => {
  it('formats timestamps as a time and handles invalid values', () => {
    expect(formatMessageTime(Date.UTC(2025, 0, 1, 12, 34, 56))).toMatch(/\d{2}:\d{2}:\d{2}/)
    expect(formatMessageTime(Number.NaN)).toBe('—')
  })

  it('normalizes and truncates payload previews without exceeding the limit', () => {
    expect(truncatePayloadPreview('  {\n  "temperature": 21  }  ', 14)).toBe('{ "temperatur…')
    expect(truncatePayloadPreview('short', 10)).toBe('short')
    expect(truncatePayloadPreview('long', 1)).toBe('…')
  })

  it('scales values into the chart bounds and reports their range', () => {
    const scale = scaleChartValues([0, 5, 10], 100, 100, 10)
    expect(scale.min).toBe(0)
    expect(scale.max).toBe(10)
    expect(scale.points).toEqual([
      { x: 10, y: 90, value: 0 },
      { x: 50, y: 50, value: 5 },
      { x: 90, y: 10, value: 10 },
    ])
  })

  it('centers a flat series and safely handles empty or non-finite values', () => {
    expect(scaleChartValues([4, 4], 100, 80, 10).points.map(({ y }) => y)).toEqual([40, 40])
    expect(scaleChartValues([Number.NaN, Number.POSITIVE_INFINITY], 100, 80).points).toEqual([])
  })
})
