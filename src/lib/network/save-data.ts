/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Metered / Save-Data network detector. Uses the Network
   Information API safely without any `any` casts so heavy
   sample-manifest or optional extension preloads can defer
   until explicit user action on constrained connections.
   ────────────────────────────────────────────────────────── */

interface NetworkInformationLike {
  saveData?: boolean
  effectiveType?: string
}

interface NavigatorWithConnection {
  connection?: NetworkInformationLike
  mozConnection?: NetworkInformationLike
  webkitConnection?: NetworkInformationLike
}

/** Return true when the user enabled Save-Data or is on a 2G/slow-2g connection. */
export function isSaveDataEnabled(
  nav: NavigatorWithConnection | undefined =
    typeof navigator !== 'undefined' ? (navigator as unknown as NavigatorWithConnection) : undefined,
): boolean {
  if (!nav) return false
  const conn = nav.connection ?? nav.mozConnection ?? nav.webkitConnection
  if (!conn) return false
  if (conn.saveData === true) return true
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g'
}
