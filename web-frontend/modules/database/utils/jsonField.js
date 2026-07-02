export const JSON_FIELD_VALUE_TYPES = {
  OBJECT: 'object',
  ARRAY: 'array',
  TEXT: 'text',
  NUMBER: 'number',
  BOOLEAN: 'boolean',
  NULL: 'null',
}

export function cloneJsonValue(value) {
  if (value === undefined) {
    return null
  }
  return JSON.parse(JSON.stringify(value))
}

export function getJsonValueType(value) {
  if (value === null || value === undefined) {
    return JSON_FIELD_VALUE_TYPES.NULL
  }
  if (Array.isArray(value)) {
    return JSON_FIELD_VALUE_TYPES.ARRAY
  }
  if (typeof value === 'object') {
    return JSON_FIELD_VALUE_TYPES.OBJECT
  }
  if (typeof value === 'number') {
    return JSON_FIELD_VALUE_TYPES.NUMBER
  }
  if (typeof value === 'boolean') {
    return JSON_FIELD_VALUE_TYPES.BOOLEAN
  }
  return JSON_FIELD_VALUE_TYPES.TEXT
}

export function createJsonValueForType(type, previousValue = null) {
  switch (type) {
    case JSON_FIELD_VALUE_TYPES.OBJECT:
      return getJsonValueType(previousValue) === JSON_FIELD_VALUE_TYPES.OBJECT
        ? cloneJsonValue(previousValue)
        : {}
    case JSON_FIELD_VALUE_TYPES.ARRAY:
      return Array.isArray(previousValue) ? cloneJsonValue(previousValue) : []
    case JSON_FIELD_VALUE_TYPES.TEXT:
      return typeof previousValue === 'string' ? previousValue : ''
    case JSON_FIELD_VALUE_TYPES.NUMBER:
      return typeof previousValue === 'number' ? previousValue : 0
    case JSON_FIELD_VALUE_TYPES.BOOLEAN:
      return typeof previousValue === 'boolean' ? previousValue : false
    case JSON_FIELD_VALUE_TYPES.NULL:
    default:
      return null
  }
}

export function stringifyJsonValue(value, indentation = 2) {
  if (value === undefined || value === null) {
    return ''
  }
  return JSON.stringify(value, null, indentation)
}

export function parseJsonValue(value) {
  const trimmed = value.trim()
  if (trimmed === '') {
    return { value: null, error: null }
  }

  try {
    return { value: JSON.parse(trimmed), error: null }
  } catch (error) {
    return { value: null, error }
  }
}

export function formatJsonPreview(value) {
  if (value === null || value === undefined || value === '') {
    return ''
  }

  if (Array.isArray(value)) {
    const label = value.length === 1 ? '1 item' : `${value.length} items`
    const preview = value.slice(0, 3).map(formatJsonPreview).filter(Boolean)
    return preview.length > 0
      ? `[${label}] ${preview.join(', ')}`
      : `[${label}]`
  }

  if (typeof value === 'object') {
    const keys = Object.keys(value)
    const label = keys.length === 1 ? '1 key' : `${keys.length} keys`
    return keys.length > 0
      ? `{${label}} ${keys.slice(0, 3).join(', ')}`
      : `{${label}}`
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false'
  }

  return String(value)
}

export function jsonValuesAreEqual(valueA, valueB) {
  return JSON.stringify(valueA ?? null) === JSON.stringify(valueB ?? null)
}
