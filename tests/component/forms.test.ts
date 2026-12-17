// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { focusFirstError } from '../../src/lib/forms'

afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks() })
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))

describe('focusFirstError', () => {
  it('puts the cursor on the first field marked invalid, once the marks have been drawn', async () => {
    document.body.innerHTML = '<form><input id="a" aria-invalid="false"><input id="b" aria-invalid="true"><input id="c" aria-invalid="true"></form>'
    focusFirstError(document.querySelector('form')!)
    await frame(); await frame()
    expect(document.activeElement?.id).toBe('b')
  })
  it('does nothing when no field is invalid', async () => {
    document.body.innerHTML = '<form><input id="a" aria-invalid="false"></form>'
    focusFirstError(document.querySelector('form')!)
    await frame(); await frame()
    expect(document.activeElement).toBe(document.body)
  })
})
