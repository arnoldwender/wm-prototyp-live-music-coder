// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Arnold Wender / Wender Media

import { app, Tray, Menu, nativeImage, BrowserWindow } from 'electron'

// --- Module-level tray reference for cleanup ---
let tray: Tray | null = null

// Monochrome 32x32 (@2x for 16x16pt) 5-bar waveform icon for menu bar / system tray
const TRAY_WAVEFORM_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAQklEQVR42mNgGAVDHLxGwqMOGP4OwGbZqAPo6qiR5QBKLBuUDiDZUaMOGHXAsHPAaEk4shwwfNsDo23CUQeMApoAABTmxknUfK/nAAAAAElFTkSuQmCC'

/**
 * Create the system tray icon with context menu.
 * Click toggles window visibility. Context menu provides quick actions.
 */
export function createTray(getMainWindow: () => BrowserWindow | null): Tray {
  const rawIcon = nativeImage.createFromDataURL(TRAY_WAVEFORM_PNG_DATA_URL)
  const icon = rawIcon.resize({ width: 16, height: 16 })
  if (process.platform === 'darwin') {
    icon.setTemplateImage(true)
  }

  tray = new Tray(icon)
  tray.setToolTip('Live Music Coder')

  const toggleVisible = (): void => {
    const win = getMainWindow()
    if (!win || win.isDestroyed()) return
    if (win.isVisible()) {
      win.hide()
    } else {
      win.show()
      win.focus()
    }
  }

  // --- Build context menu ---
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show / Hide',
      click: toggleVisible,
    },
    { type: 'separator' },
    {
      label: 'Play / Stop',
      click: () => {
        const win = getMainWindow()
        if (win && !win.isDestroyed()) {
          win.webContents.send('menu:action', 'toggle-play')
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit()
      },
    },
  ])

  tray.setContextMenu(contextMenu)

  // --- Click toggles window visibility ---
  tray.on('click', toggleVisible)

  return tray
}

/**
 * Destroy the tray icon. Called during app shutdown.
 */
export function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
}
