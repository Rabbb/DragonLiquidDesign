import { describe, expect, it } from 'vitest'
import * as library from './index'

describe('@dragon-liquid/dlmdx public API', () => {
  it('keeps the TodoMoe MarkdownX compatibility alias', () => {
    expect(library.DlMarkdownX).toBe(library.DlMdx)
    expect(library).toHaveProperty('parseDlMdx')
    expect(library).toHaveProperty('createDlMdxRegistry')
    expect(library).not.toHaveProperty('createDlMdxOfficialRegistry')
    expect(library).toHaveProperty('createDlMdxSecurityPolicy')
    expect(library).toHaveProperty('getDlMdxRustCoreStatus')
  })
})
