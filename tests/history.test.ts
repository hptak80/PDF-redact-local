import { describe, expect, it } from 'vitest'
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from '../src/lib/history'

describe('undo/redo history', () => {
  it('walks backward and forward through redaction snapshots', () => {
    let state = createHistory<string[]>([])
    state = pushHistory(state, ['a'])
    state = pushHistory(state, ['a', 'b'])
    expect(canUndo(state)).toBe(true)
    state = undoHistory(state)
    expect(state.present).toEqual(['a'])
    expect(canRedo(state)).toBe(true)
    state = redoHistory(state)
    expect(state.present).toEqual(['a', 'b'])
  })
})
