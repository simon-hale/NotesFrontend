// Old Blink drops mixed colors from borders and shadows before the CSSOM can read them.
// Preserve the authored tokens separately, without overriding the native declaration.
module.exports = {
  postcssPlugin: 'notes-preserve-colors',
  Once(root) {
    if (root.source?.input.file?.includes('node_modules')) return
    root.walkDecls(/^(?:box-shadow|border|border-color)$/, declaration => {
      const prop = '--notes-source-' + declaration.prop
      if (declaration.value.includes('color-mix(') && declaration.next()?.prop !== prop) {
        declaration.cloneAfter({ prop, important: false })
      }
    })
  },
}
