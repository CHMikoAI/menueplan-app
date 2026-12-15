import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

type Held = { top: number; stop: () => void }

/**
 * Keeps an element in its place on screen while content above it changes, like the input of a
 * chat: the add form of the shopping list stays put when a new item appears in a section above.
 * Call `hold()` right before the change and `release()` once it is saved.
 *
 * It restores the element's position on screen after each render of the owner, which must
 * re-render when the content changes. The browser may already have kept it in place (scroll
 * clamping at the end of the page, scroll anchoring), then nothing moves. Scrolling by the user
 * while holding moves the place to keep instead of being undone.
 */
export function useScrollAnchor(ref: RefObject<HTMLElement | null>) {
  const held = useRef<Held | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    const anchor = held.current
    if (!element || !anchor) return
    const delta = Math.round(element.getBoundingClientRect().top - anchor.top)
    if (delta !== 0) window.scrollBy(0, delta)
  })

  const release = useCallback(() => {
    held.current?.stop()
    held.current = null
  }, [])

  const hold = useCallback(() => {
    const element = ref.current
    if (!element) return
    release()
    const anchor: Held = { top: element.getBoundingClientRect().top, stop: () => {} }
    const onScroll = () => {
      anchor.top = element.getBoundingClientRect().top
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    anchor.stop = () => window.removeEventListener('scroll', onScroll)
    held.current = anchor
  }, [ref, release])

  useEffect(() => release, [release])

  return { hold, release }
}
