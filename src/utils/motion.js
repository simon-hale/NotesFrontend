import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

// UI timing only. Never defer a request, state update or route mount.
const timing = Object.freeze({
  context: 60,
  content: 125,
  showBusy: 300,
  minBusy: 400,
  sessionFallback: 1200,
  slowFrame: 55,
})

export function useViewMotion(route) {
  const checkingSession = ref(true)
  const phase = ref('')
  const navIntro = ref(true)
  const sessionHint = useBusyHint(checkingSession)
  const root = document.documentElement
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const timeline = { '--context-at': timing.context + 'ms', '--content-at': timing.content + 'ms' }
  let first = true
  let previousRoute
  let fallback
  let frame
  const end = () => {
    cancelAnimationFrame(frame)
    phase.value = ''
    navIntro.value = false
  }
  // Only sample while the first content entrance is active. On a slow
  // frame, drop the remaining choreography, keeping all content usable.
  const guardIntro = () => {
    let last = performance.now()
    const sample = () => {
      if (phase.value !== 'notes-intro') return
      const now = performance.now()
      if (now - last > timing.slowFrame) return end()
      last = now
      frame = requestAnimationFrame(sample)
    }
    frame = requestAnimationFrame(sample)
  }
  const keys = () => {
    if (!root.hasAttribute('data-notes-keys')) root.setAttribute('data-notes-keys', '')
    end()
  }
  const pointer = () => root.removeAttribute('data-notes-keys')
  const sessionReady = () => {
    clearTimeout(fallback)
    checkingSession.value = false
  }

  watch([() => route.name, checkingSession], ([name, pending]) => {
    if (!name || (pending && ['filedisk', 'readingpage', 'accountmanagement'].includes(name))) return
    if (previousRoute === name) return
    previousRoute = name
    if (!media.matches && !root.hasAttribute('data-notes-keys')) {
      phase.value = first ? 'notes-intro' : 'notes-route'
      if (first) guardIntro()
    }
    first = false
    if (media.matches) end()
  })

  onMounted(() => {
    // A slow session check must not lock the guest interface indefinitely.
    fallback = setTimeout(sessionReady, timing.sessionFallback)
    window.addEventListener('keydown', keys, true)
    window.addEventListener('pointerdown', pointer, true)
    media.addEventListener('change', end)
  })
  onBeforeUnmount(() => {
    clearTimeout(fallback)
    cancelAnimationFrame(frame)
    window.removeEventListener('keydown', keys, true)
    window.removeEventListener('pointerdown', pointer, true)
    media.removeEventListener('change', end)
    pointer()
  })
  return { navIntro, checkingSession, sessionHint, sessionReady, timeline, phase, end }
}

// Only the non-blocking accent line has a minimum lifetime. Real content,
// buttons and error messages always follow the actual request immediately.
export function useBusyHint(active) {
  const shown = ref(false)
  let since = 0
  watch(active, (busy, _, clean) => {
    if (busy === shown.value) return
    const delay = busy ? timing.showBusy : Math.max(0, timing.minBusy - (performance.now() - since))
    const timer = setTimeout(() => {
      shown.value = busy
      if (busy) since = performance.now()
    }, delay)
    clean(() => clearTimeout(timer))
  }, { immediate: true })
  return shown
}
