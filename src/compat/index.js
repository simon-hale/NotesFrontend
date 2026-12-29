import { resolveLegacyMixes } from './legacyColors'
import './legacy.css'

// Chromium 114 accepts color-mix(), yet some mixed shadows resolve to currentColor.
// Test a translucent theme token in the affected properties, independently of the user agent.
function needsMixedColors() {
  if (!CSS.supports('color', 'color-mix(in srgb, red 50%, transparent)')) return true
  const probe = document.createElement('span')
  const mix = 'color-mix(in srgb, var(--sample) 36%, transparent)'
  probe.style.cssText = 'position:absolute;visibility:hidden;color:rgb(1,2,3);--sample:rgba(40,80,120,.12)'
  probe.style.border = '1px solid ' + mix
  probe.style.boxShadow = '0 1px 2px ' + mix
  probe.style.backgroundImage = 'linear-gradient(' + mix + ', transparent)'
  document.body.appendChild(probe)
  const { borderTopColor, boxShadow, backgroundImage, color } = getComputedStyle(probe)
  probe.remove()
  return borderTopColor === color || boxShadow === 'none' ||
    boxShadow.includes(color) || backgroundImage === 'none'
}

export function applyCompatibility() {
  if (needsMixedColors()) resolveLegacyMixes()
}
