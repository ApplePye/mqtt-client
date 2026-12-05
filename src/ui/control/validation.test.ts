import { describe, expect, it } from 'vitest'
import { expandPayload, validateConnectionOptions, validateTopic, validateTopicFilter } from './validation'
import type { ConnectionOptions } from '../../contracts'

const options: ConnectionOptions = {
  brokerUrl: 'wss://broker.example/mqtt', clientId: 'client',
  keepAliveSeconds: 60, cleanSession: true, autoReconnect: true,
}

describe('AP3-Validierung', () => {
  it.each(['#', '+', 'haus/+/temperatur', 'haus/#', '/', 'haus//licht', '$SYS/#', '😀/温度'])(
    'akzeptiert gültigen Filter %s', filter => expect(validateTopicFilter(filter)).toBeNull(),
  )
  it.each(['', 'haus/te+mp', 'haus/#/licht', 'haus/##', 'haus/+licht', 'a\0b', '\uD800'])(
    'verwirft ungültigen Filter %s', filter => expect(validateTopicFilter(filter)).toBeTruthy(),
  )
  it.each(['haus/licht', '/', 'haus//licht', '$SYS/status', '😀/温度', ' ein topic '])(
    'akzeptiert gültiges Topic %s', topic => expect(validateTopic(topic)).toBeNull(),
  )
  it.each(['', '#', 'haus/+', 'haus/a#', 'a\0b', '\uDFFF'])(
    'verwirft ungültiges Topic %s', topic => expect(validateTopic(topic)).toBeTruthy(),
  )
  it('prüft UTF-8-Bytes und die MQTT-Längengrenze', () => {
    expect(validateTopic('a'.repeat(65535))).toBeNull()
    expect(validateTopic('ä'.repeat(32768))).toBeTruthy()
    expect(validateTopicFilter('a'.repeat(65536))).toBeTruthy()
  })
  it.each(['ws://localhost:9001', 'wss://broker.example:8884/mqtt'])(
    'akzeptiert WebSocket-URL %s', brokerUrl => expect(validateConnectionOptions({ ...options, brokerUrl })).toBeNull(),
  )
  it.each(['mqtt://broker.example', 'https://broker.example', 'wss://', 'wss://user:secret@broker.example', 'wss://broker.example/#fragment'])(
    'verwirft Broker-URL %s', brokerUrl => expect(validateConnectionOptions({ ...options, brokerUrl })).toBeTruthy(),
  )
  it.each([-1, 65536, 1.5, NaN, Infinity])('verwirft ungültiges Keep-Alive %s', keepAliveSeconds => {
    expect(validateConnectionOptions({ ...options, keepAliveSeconds })).toBeTruthy()
  })
  it('prüft Client-ID und Last Will', () => {
    expect(validateConnectionOptions({ ...options, clientId: ' ' })).toBeTruthy()
    expect(validateConnectionOptions({ ...options, lastWill: { topic: 'bad/+', payload: '', qos: 0, retain: false } })).toBeTruthy()
  })
  it('ersetzt alle Platzhalter und erhält sonstige Payload-Zeichen', () => {
    expect(expandPayload('{"n":{{counter}},"at":"{{timestamp}}","again":{{counter}}}', 3, 'time'))
      .toBe('{"n":3,"at":"time","again":3}')
    expect(expandPayload('{{unknown}}', 1, 'time')).toBe('{{unknown}}')
  })
})
