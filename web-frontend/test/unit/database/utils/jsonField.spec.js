import {
  cloneJsonValue,
  formatJsonPreview,
  jsonValuesAreEqual,
  parseJsonValue,
  stringifyJsonValue,
} from '@baserow/modules/database/utils/jsonField'

describe('JSON field utilities', () => {
  test('parseJsonValue parses valid JSON and treats blanks as null', () => {
    expect(parseJsonValue('{"name":"Ada","active":true}')).toStrictEqual({
      value: { name: 'Ada', active: true },
      error: null,
    })
    expect(parseJsonValue('')).toStrictEqual({ value: null, error: null })
  })

  test('parseJsonValue returns the parse error for invalid JSON', () => {
    const result = parseJsonValue('{name: Ada}')

    expect(result.value).toBeNull()
    expect(result.error).toBeInstanceOf(SyntaxError)
  })

  test('stringifyJsonValue returns compact, pretty, and empty values', () => {
    const value = { name: 'Ada', tags: ['math'] }

    expect(stringifyJsonValue(value, 0)).toBe('{"name":"Ada","tags":["math"]}')
    expect(stringifyJsonValue(value)).toContain('\n')
    expect(stringifyJsonValue(null)).toBe('')
    expect(stringifyJsonValue(undefined)).toBe('')
  })

  test('formatJsonPreview summarizes objects, arrays, and scalar values', () => {
    expect(formatJsonPreview({ name: 'Ada', active: true })).toBe(
      '{2 keys} name, active'
    )
    expect(formatJsonPreview(['Ada', 12, true, null])).toBe(
      '[4 items] Ada, 12, true'
    )
    expect(formatJsonPreview(false)).toBe('false')
    expect(formatJsonPreview(null)).toBe('')
  })

  test('cloneJsonValue and jsonValuesAreEqual handle nested values', () => {
    const value = { nested: [{ count: 1 }] }
    const cloned = cloneJsonValue(value)

    expect(cloned).toStrictEqual(value)
    expect(cloned).not.toBe(value)
    expect(jsonValuesAreEqual(value, cloned)).toBe(true)
    expect(jsonValuesAreEqual(value, { nested: [{ count: 2 }] })).toBe(false)
    expect(jsonValuesAreEqual(undefined, null)).toBe(true)
  })
})
