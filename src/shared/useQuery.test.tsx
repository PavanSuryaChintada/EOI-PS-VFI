import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useQuery } from './useQuery'

describe('useQuery', () => {
  it('starts loading, then returns data', async () => {
    const { result } = renderHook(() => useQuery(() => Promise.resolve(42), []))
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toBe(42)
    expect(result.current.error).toBeNull()
  })

  it('returns an Error when the query fails', async () => {
    const { result } = renderHook(() => useQuery(() => Promise.reject(new Error('offline')), []))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error?.message).toBe('offline')
    expect(result.current.data).toBeUndefined()
  })

  it('wraps non-Error rejections', async () => {
    const { result } = renderHook(() => useQuery(() => Promise.reject('nope'), []))
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error))
  })

  it('reload() fetches again and keeps old data while loading', async () => {
    const fn = vi.fn().mockResolvedValueOnce('first').mockResolvedValueOnce('second')
    const { result } = renderHook(() => useQuery(fn, []))
    await waitFor(() => expect(result.current.data).toBe('first'))
    act(() => result.current.reload())
    expect(result.current.loading).toBe(true)
    expect(result.current.data).toBe('first')
    await waitFor(() => expect(result.current.data).toBe('second'))
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('refetches when deps change and ignores stale responses', async () => {
    let resolveOld: (v: string) => void = () => {}
    const fn = vi.fn((id: string) => (id === 'a' ? new Promise<string>((r) => (resolveOld = r)) : Promise.resolve(`row ${id}`)))
    const { result, rerender } = renderHook(({ id }) => useQuery(() => fn(id), [id]), { initialProps: { id: 'a' } })
    rerender({ id: 'b' })
    await waitFor(() => expect(result.current.data).toBe('row b'))
    await act(async () => resolveOld('row a'))
    expect(result.current.data).toBe('row b')
    expect(result.current.loading).toBe(false)
  })
})
