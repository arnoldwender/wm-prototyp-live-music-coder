// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Arnold Wender / Wender Media

import { ipcMain, BrowserWindow } from 'electron'
import { assertOwnIpcSender, type SenderOriginConfig } from '../url-guard'

/** Attach fullscreen state forwarding listeners to a newly created window. */
export function attachWindowFullscreenListeners(win: BrowserWindow): void {
  win.on('enter-full-screen', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('window:fullscreen-changed', true)
    }
  })

  win.on('leave-full-screen', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('window:fullscreen-changed', false)
    }
  })
}

/**
 * Register window management IPC handlers.
 *
 * NOTE: `window:popout` was removed because `/popout/:panelId` has no route in
 * `src/App.tsx` (rendered `<NotFound />`) and had zero callers in `src/`.
 */
export function registerWindowHandlers(
  getMainWindow: () => BrowserWindow | null,
  originConfig: SenderOriginConfig,
): void {
  // --- Toggle fullscreen ---
  ipcMain.on('window:fullscreen', (event, enabled: unknown) => {
    assertOwnIpcSender(event, originConfig)
    if (typeof enabled !== 'boolean') return
    const win = getMainWindow()
    if (win && !win.isDestroyed()) {
      win.setFullScreen(enabled)
    }
  })
}

/** Retained as a no-op hook for shutdown symmetry in main.ts. */
export function closeAllPopouts(): void {
  // No pop-out windows are created.
}
