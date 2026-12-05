/**
 * AP2 – Tests für topicMatches / isValidTopicFilter.
 */
import { describe, it, expect } from 'vitest'
import { topicMatches, isValidTopicFilter } from './topicMatches'

describe('topicMatches', () => {
  it('exakter Filter passt nur zum identischen Topic', () => {
    expect(topicMatches('haus/temp', 'haus/temp')).toBe(true)
    expect(topicMatches('haus/temp', 'haus/licht')).toBe(false)
    expect(topicMatches('haus/temp', 'haus/temp/oben')).toBe(false)
  })

  it('"haus/+/temp" passt zu "haus/kueche/temp", aber nicht zu "haus/kueche/oben/temp"', () => {
    expect(topicMatches('haus/+/temp', 'haus/kueche/temp')).toBe(true)
    expect(topicMatches('haus/+/temp', 'haus/kueche/oben/temp')).toBe(false)
  })

  it('"+" passt auch zu einer leeren Ebene: "haus/+/temp" passt zu "haus//temp"', () => {
    expect(topicMatches('haus/+/temp', 'haus//temp')).toBe(true)
  })

  it('"haus/#" passt zu "haus", "haus/a" und "haus/a/b"', () => {
    expect(topicMatches('haus/#', 'haus')).toBe(true)
    expect(topicMatches('haus/#', 'haus/a')).toBe(true)
    expect(topicMatches('haus/#', 'haus/a/b')).toBe(true)
  })

  it('"#" passt zu allem – außer zu Topics, die mit "$" beginnen', () => {
    expect(topicMatches('#', 'haus/temp')).toBe(true)
    expect(topicMatches('#', 'geraete/status')).toBe(true)
    expect(topicMatches('#', '$SYS/status')).toBe(false)
    expect(topicMatches('$SYS/#', '$SYS/status')).toBe(true)
  })

  it('"+/info" passt nicht zu "$SYS/info"', () => {
    expect(topicMatches('+/info', '$SYS/info')).toBe(false)
    expect(topicMatches('+/info', 'haus/info')).toBe(true)
  })

  it('Groß-/Kleinschreibung wird unterschieden', () => {
    expect(topicMatches('haus/temp', 'Haus/temp')).toBe(false)
    expect(topicMatches('haus/temp', 'haus/Temp')).toBe(false)
  })
})

describe('isValidTopicFilter', () => {
  it('akzeptiert "a/b", "a/+/c", "a/#", "#", "+"', () => {
    expect(isValidTopicFilter('a/b')).toBe(true)
    expect(isValidTopicFilter('a/+/c')).toBe(true)
    expect(isValidTopicFilter('a/#')).toBe(true)
    expect(isValidTopicFilter('#')).toBe(true)
    expect(isValidTopicFilter('+')).toBe(true)
  })

  it('lehnt den leeren String ab', () => {
    expect(isValidTopicFilter('')).toBe(false)
  })

  it('lehnt "#" an einer anderen Stelle als am Ende ab ("a/#/b")', () => {
    expect(isValidTopicFilter('a/#/b')).toBe(false)
  })

  it('lehnt Wildcards innerhalb einer Ebene ab ("a/b+", "a/x#")', () => {
    expect(isValidTopicFilter('a/b+')).toBe(false)
    expect(isValidTopicFilter('a/x#')).toBe(false)
  })
})