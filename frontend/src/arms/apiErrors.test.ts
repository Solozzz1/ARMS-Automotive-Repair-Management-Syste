import { describe, expect, it } from 'vitest'
import {
  describeNetworkOrProxyFailure,
  errorMessageFromApiResponseBody,
  errorMessageFromHttpFailure,
  parsePositiveIntId,
} from './apiErrors'

describe('parsePositiveIntId', () => {
  it('returns null for empty or invalid input', () => {
    expect(parsePositiveIntId('')).toBeNull()
    expect(parsePositiveIntId('   ')).toBeNull()
    expect(parsePositiveIntId('0')).toBeNull()
    expect(parsePositiveIntId('-1')).toBeNull()
    expect(parsePositiveIntId('3.5')).toBeNull()
    expect(parsePositiveIntId('abc')).toBeNull()
  })

  it('returns positive integers', () => {
    expect(parsePositiveIntId('12')).toBe(12)
    expect(parsePositiveIntId('  7 ')).toBe(7)
  })
})

describe('errorMessageFromApiResponseBody', () => {
  it('extracts message from Nest JSON', () => {
    const raw = JSON.stringify({ message: 'Job card 0 not found', error: 'Not Found', statusCode: 404 })
    expect(errorMessageFromApiResponseBody(raw)).toBe('Job card 0 not found')
  })

  it('joins class-validator message array', () => {
    const raw = JSON.stringify({
      statusCode: 400,
      message: ['phone must be longer than or equal to 5 characters', 'fullName should not be empty'],
      error: 'Bad Request',
    })
    expect(errorMessageFromApiResponseBody(raw)).toBe(
      'phone must be longer than or equal to 5 characters; fullName should not be empty',
    )
  })

  it('filters empty strings in message array', () => {
    const raw = JSON.stringify({ message: ['  ', 'Only this'] })
    expect(errorMessageFromApiResponseBody(raw)).toBe('Only this')
  })

  it('returns plain text unchanged', () => {
    expect(errorMessageFromApiResponseBody('plain error')).toBe('plain error')
  })
})

describe('errorMessageFromHttpFailure', () => {
  it('uses API JSON message when present', () => {
    const raw = JSON.stringify({ statusCode: 401, message: 'Invalid login id or password.' })
    expect(errorMessageFromHttpFailure(401, raw)).toBe('Invalid login id or password.')
  })

  it('falls back when body is empty (e.g. dev proxy)', () => {
    expect(errorMessageFromHttpFailure(500, '')).toContain('server')
    expect(errorMessageFromHttpFailure(502, '   ')).toContain('dev proxy')
  })

  it('avoids dumping HTML into the UI', () => {
    const html = '<!DOCTYPE html><html><body>Error</body></html>'
    expect(errorMessageFromHttpFailure(502, html)).toContain('dev proxy')
  })
})

describe('describeNetworkOrProxyFailure', () => {
  it('recognizes AggregateError with ECONNREFUSED', () => {
    const err = new AggregateError([new Error('connect ECONNREFUSED 127.0.0.1:3000')])
    const msg = describeNetworkOrProxyFailure(err)
    expect(msg).toBeTruthy()
    expect(msg).toContain('Could not connect to the API')
  })

  it('returns null for unrelated errors', () => {
    expect(describeNetworkOrProxyFailure(new Error('Validation failed'))).toBeNull()
  })
})
