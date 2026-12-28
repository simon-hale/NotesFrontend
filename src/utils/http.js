import $ from 'jquery'
import i18n from '@/i18n'
import { BASE_URL } from '@/config'
import { guardRequest } from './webSession'

const COMMON_HTTP_ERROR_KEY_MAP = Object.freeze({
  400: 'common.badRequest',
  401: 'common.unauthorized',
  403: 'common.forbidden',
  404: 'common.apiNotFound',
  500: 'common.serverError',
  0: 'common.networkError',
  default: 'common.unknownError',
})

const AUTH_HTTP_ERROR_KEY_MAP = Object.freeze({
  400: 'auth.badRequest',
  401: 'auth.unauthorized',
  403: 'auth.incorrectCredentials',
  404: 'auth.apiNotFound',
  500: 'auth.serverError',
  0: 'auth.networkError',
  default: 'auth.unknownError',
})

const normalizeStatus = (status) => {
  const parsedStatus = Number(status)
  return Number.isFinite(parsedStatus) ? parsedStatus : -1
}

const getCurrentLanguage = () => {
  const locale = i18n.global?.locale
  if (typeof locale === 'string') return locale
  return locale?.value ?? 'zh-CN'
}

const getHttpErrorMessage = (t, status, messageKeyMap = COMMON_HTTP_ERROR_KEY_MAP) => {
  const normalizedStatus = normalizeStatus(status)
  const messageKey = messageKeyMap[normalizedStatus] ?? messageKeyMap.default
  return t(messageKey)
}

/* ------------------------------------------------------------------ *
 * Browser HTTP configuration.
 *
 * The browser authenticates with the HttpOnly `notes-auth` cookie, so
 * every jQuery request has to be sent with credentials. Unsafe requests
 * to the backend additionally carry the `X-XSRF-TOKEN` header taken from
 * the JavaScript readable `XSRF-TOKEN` cookie.
 *
 * The `notes-auth` cookie is HttpOnly and must never be read here.
 * ------------------------------------------------------------------ */

const CSRF_COOKIE_NAME = 'XSRF-TOKEN'
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN'
const CSRF_SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS', 'TRACE']
const CSRF_HEADER_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE']

// `decodeURIComponent` throws on malformed input, so stay on the raw value.
const safeDecodeURIComponent = (value) => {
  try {
    return decodeURIComponent(value)
  } catch (error) {
    return value
  }
}

// Reads a JavaScript readable cookie without touching HttpOnly cookies.
const readCookie = (name) => {
  if (typeof document === 'undefined' || typeof document.cookie !== 'string') return ''

  const prefix = `${name}=`
  const segments = document.cookie ? document.cookie.split(';') : []

  for (const segment of segments) {
    const cookie = segment.trim()
    if (!cookie.startsWith(prefix)) continue

    return safeDecodeURIComponent(cookie.slice(prefix.length))
  }

  return ''
}

// Resolve an empty BASE_URL against this page. Fail closed on malformed or unrelated URLs.
const isBackendRequest = (url) => {
  if (typeof window === 'undefined' || typeof url !== 'string' || typeof BASE_URL !== 'string') return false
  try {
    const backend = new URL(BASE_URL || '/', window.location.href)
    const request = new URL(url, window.location.href)
    const prefix = backend.pathname.replace(/\/+$/, '')
    return request.origin === backend.origin && request.pathname.startsWith(`${prefix}/api/`)
  } catch {
    return false
  }
}

const isUnsafeMethod = (method) => {
  const normalizedMethod = typeof method === 'string' && method !== '' ? method.toUpperCase() : 'GET'

  if (CSRF_SAFE_METHODS.includes(normalizedMethod)) return false
  return CSRF_HEADER_METHODS.includes(normalizedMethod)
}

const applyCsrfHeader = (xhr, settings) => {
  if (!xhr || !settings || !isUnsafeMethod(settings.type || settings.method)) return
  const csrfToken = readCookie(CSRF_COOKIE_NAME)
  if (!csrfToken) return

  xhr.setRequestHeader(CSRF_HEADER_NAME, csrfToken)
}

const configureHttp = () => {
  $.ajaxSetup({
    beforeSend(xhr, settings) {
      if (!isBackendRequest(settings.url)) return
      const path = new URL(settings.url, window.location.href).pathname
      if (!guardRequest(xhr, path)) return false
      settings.xhrFields = { ...settings.xhrFields, withCredentials: true }
      applyCsrfHeader(xhr, settings)
    },
  })
}

export {
  AUTH_HTTP_ERROR_KEY_MAP,
  COMMON_HTTP_ERROR_KEY_MAP,
  configureHttp,
  getCurrentLanguage,
  getHttpErrorMessage,
}
