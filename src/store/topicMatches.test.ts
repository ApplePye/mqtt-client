/**
 * AP2 – Tests für topicMatches / isValidTopicFilter.
 * Ersetzt jedes `it.todo` durch einen echten Test (`it(..., () => { ... })`).
 */
import { describe, it } from 'vitest'

describe('topicMatches', () => {
  it.todo('exakter Filter passt nur zum identischen Topic')
  it.todo('"haus/+/temp" passt zu "haus/kueche/temp", aber nicht zu "haus/kueche/oben/temp"')
  it.todo('"+" passt auch zu einer leeren Ebene: "haus/+/temp" passt zu "haus//temp"')
  it.todo('"haus/#" passt zu "haus", "haus/a" und "haus/a/b"')
  it.todo('"#" passt zu allem – außer zu Topics, die mit "$" beginnen')
  it.todo('"+/info" passt nicht zu "$SYS/info"')
  it.todo('Groß-/Kleinschreibung wird unterschieden')
})

describe('isValidTopicFilter', () => {
  it.todo('akzeptiert "a/b", "a/+/c", "a/#", "#", "+"')
  it.todo('lehnt den leeren String ab')
  it.todo('lehnt "#" an einer anderen Stelle als am Ende ab ("a/#/b")')
  it.todo('lehnt Wildcards innerhalb einer Ebene ab ("a/b+", "a/x#")')
})
