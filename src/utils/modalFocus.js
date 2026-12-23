// Only for the three custom disk dialogs. Element Plus manages its own traps.
const openers = new WeakMap()

function focusable(panel) {
  return Array.from(panel.querySelectorAll(
    'button:enabled, input:enabled:not([type="hidden"]), a[href], [tabindex="0"]'
  )).filter(node => node.tabIndex >= 0 && node.getClientRects().length)
}

function cycle(event) {
  if (event.key !== 'Tab') return
  const panel = event.currentTarget
  const items = focusable(panel)
  const start = items[0]
  const last = items[items.length - 1]
  if (!start || !items.includes(document.activeElement) ||
      document.activeElement === (event.shiftKey ? start : last)) {
    event.preventDefault()
    const next = (event.shiftKey ? last : start) || panel
    next.focus()
  }
}

export default {
  beforeMount(panel) {
    openers.set(panel, document.activeElement)
  },
  mounted(panel) {
    panel.addEventListener('keydown', cycle)
    const target = panel.querySelector('#disk-rename-input, [aria-pressed="true"], .disk-dialog-button--ghost-danger') || panel
    target.focus({ preventScroll: true })
    document.getElementById('app').inert = true
  },
  beforeUnmount(panel) {
    panel.removeEventListener('keydown', cycle)
    document.getElementById('app').inert = false
    const opener = openers.get(panel)
    if (opener?.isConnected) opener.focus({ preventScroll: true })
    openers.delete(panel)
  },
}
