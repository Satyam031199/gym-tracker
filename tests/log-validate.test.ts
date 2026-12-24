import { describe, expect, it } from 'vitest'
import { detectImage, isUuid, parseSetInput } from '../src/features/log/validate'

const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f }

describe('parseSetInput', () => {
  it('accepts a normal set and trims the name', () => {
    expect(parseSetInput(form({ exercise: ' Deadlift ', weightKg: '182.5', reps: '3' }))).toEqual({ exercise: 'Deadlift', weightKg: 182.5, reps: 3 })
  })
  it.each([
    [{ exercise: '', weightKg: '100', reps: '5' }, /exercise/],
    [{ exercise: 'x'.repeat(81), weightKg: '100', reps: '5' }, /exercise/],
    [{ exercise: 'Squat', weightKg: '-1', reps: '5' }, /weight/],
    [{ exercise: 'Squat', weightKg: '1.234', reps: '5' }, /weight/],
    [{ exercise: 'Squat', weightKg: 'abc', reps: '5' }, /weight/],
    [{ exercise: 'Squat', weightKg: '100', reps: '0' }, /reps/i],
    [{ exercise: 'Squat', weightKg: '100', reps: '2.5' }, /reps/i],
  ])('rejects %o', (input, message) => {
    const r = parseSetInput(form(input))
    expect('error' in r && r.error).toMatch(message)
  })
})

describe('detectImage', () => {
  it('reads JPEG, PNG and WebP signatures', () => {
    expect(detectImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe('jpg')
    expect(detectImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))?.ext).toBe('png')
    expect(detectImage(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))?.ext).toBe('webp')
  })
  it('rejects anything else, whatever it is called', () => {
    expect(detectImage(new TextEncoder().encode('<svg onload="alert(1)">'))).toBeNull()
    expect(detectImage(new Uint8Array())).toBeNull()
  })
})

it('isUuid', () => {
  expect(isUuid('7f8c2a8e-3b1f-4c55-9a59-0a3c4a1f2b3c')).toBe(true)
  expect(isUuid("1' or '1'='1")).toBe(false)
})
