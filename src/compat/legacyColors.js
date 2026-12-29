// Notes uses sRGB mixes with a single percentage and palette colors, including translucent ones.
// Match only this grammar. Leave other color spaces and third-party functions untouched.
const mix = /color-mix\(\s*in\s+srgb\s*,\s*(var\(--[\w-]+\)|[\w#]+)\s+([\d.]+%|var\(--[\w-]+\))\s*,\s*(var\(--[\w-]+\)|(?:rgb|hsl)a?\([^()]+\)|[\w#]+)\s*\)/gi

// cssnano may serialize a palette color as HSL, short hex or a named color.
// Let the engine normalize those equivalent inputs without painting a canvas.
function color(input, theme, context) {
  const value = input.startsWith('var(') ? theme.getPropertyValue(input.slice(4, -1)).trim() : input
  if (!value || !CSS.supports('color', value)) return
  context.fillStyle = value
  const raw = context.fillStyle
  if (/^#[a-f\d]{6}$/i.test(raw)) return [...raw.slice(1).match(/../g).map(c => parseInt(c, 16)), 1]
  if (/^rgba?\(/.test(raw)) {
    const [r, g, b, alpha = 1] = raw.match(/[\d.]+/g).map(Number)
    return [r, g, b, alpha]
  }
}

function resolve(lookup, original, first, weight, second) {
  const a = lookup(first)
  const b = lookup(second)
  // Locally defined hover colors are unavailable at the document root.
  if (!a || !b) return first.startsWith('var(--disk-delete-') ? first : original
  const rgb = a.slice(0, 3)
  // The login reminder changes these percentages on hover and press.
  if (weight.startsWith('var(')) {
    return b[3] === 0 && a[3] === 1 ? 'rgba(' + rgb + ',' + weight + ')' : original
  }
  const fraction = parseFloat(weight) / 100
  const left = fraction * a[3]
  const right = (1 - fraction) * b[3]
  const alpha = left + right
  if (!alpha) return 'transparent'
  const channels = rgb.map((v, i) => Math.round((v * left + b[i] * right) / alpha))
  return 'rgba(' + channels + ',' + alpha.toFixed(5) + ')'
}

export function resolveLegacyMixes() {
  const root = document.documentElement
  const context = document.createElement('canvas').getContext('2d')
  if (!context) return
  const rules = new Map()
  function collect(list) {
    for (const rule of list) {
      if (rule instanceof CSSStyleRule) {
        const { style } = rule
        if (!style.cssText.includes('color-mix(') || rules.has(rule)) continue
        const values = new Map()
        // Read background as a shorthand: its individual longhands may still be unresolved.
        for (const prop of ['background', 'color', 'box-shadow', 'border', 'border-color', ...style]) {
          if (values.has(prop) || prop.startsWith('--notes-source-')) continue
          const value = style.getPropertyValue('--notes-source-' + prop) || style.getPropertyValue(prop)
          if (value.includes('color-mix(')) values.set(prop, value)
        }
        if (values.size) rules.set(rule, values)
      } else if (rule.cssRules) collect(rule.cssRules)
    }
  }

  function refresh() {
    const theme = getComputedStyle(root)
    const colors = new Map()
    const replace = resolve.bind(null, input => {
      if (!colors.has(input)) colors.set(input, color(input, theme, context))
      return colors.get(input)
    })
    const replacements = []
    // Read all palette values before writing to avoid repeated style recalculation.
    for (const [rule, values] of rules) {
      if (!rule.parentStyleSheet?.ownerNode?.isConnected) rules.delete(rule)
      else {
        for (const [prop, value] of values) replacements.push([rule.style, prop, value.replace(mix, replace)])
      }
    }
    for (const [style, prop, value] of replacements) style.setProperty(prop, value, style.getPropertyPriority(prop))
  }

  function add(sheet) {
    if (!sheet || (sheet.href && new URL(sheet.href).origin !== location.origin)) return
    try { collect(sheet.cssRules) } catch { /* An opaque stylesheet cannot be inspected. */ }
  }
  for (const sheet of document.styleSheets) add(sheet)
  refresh()
  new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ['data-theme'] })

  // Route chunks add link elements in production and style elements during development.
  new MutationObserver(records => {
    const previous = rules.size
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeName === 'LINK' && node.rel === 'stylesheet') {
          node.addEventListener('load', () => { add(node.sheet); refresh() }, { once: true })
        } else if (node.nodeName === 'STYLE') add(node.sheet)
      }
    }
    if (previous !== rules.size) refresh()
  }).observe(document.head, { childList: true })
}
