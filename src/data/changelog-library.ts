/* SPDX-License-Identifier: MIT
   Copyright (c) 2026 Arnold Wender / Wender Media
   ──────────────────────────────────────────────────────────
   Changelog library — structured release history derived from
   real git commits and pull requests.  Each entry maps to a
   meaningful milestone in the project timeline.

   Content language is English (matching the README).
   DE/ES translations live in each entry's optional `i18n` field
   so the /changelog page renders in the user's selected locale.
   ────────────────────────────────────────────────────────── */

/* ══════════════════════════════════════════════════════════
   Types
   ══════════════════════════════════════════════════════════ */

/** High-level category for a changelog entry. */
export type ChangelogCategory =
  | 'feature'
  | 'bugfix'
  | 'content'
  | 'architecture'
  | 'community'
  | 'release'
  /* Added 2026-08-17: a security release is not a bugfix, and burying it under
     one hides the only category a user must not skip. */
  | 'security'

/** Ordered list of categories for UI display. */
export const CHANGELOG_CATEGORIES: ChangelogCategory[] = [
  'security',
  'release',
  'feature',
  'content',
  'bugfix',
  'architecture',
  'community',
]

/** Per-locale override for title + body of a changelog entry. */
export interface ChangelogEntryLocale {
  title: string
  body: string
}

/** A single changelog entry. */
export interface ChangelogEntry {
  /** Semver tag this entry belongs to, if applicable. */
  version?: string
  /** ISO calendar date (YYYY-MM-DD). */
  date: string
  /** Short headline for the entry (English). */
  title: string
  /** Entry category. */
  category: ChangelogCategory
  /** Markdown body with details (English). */
  body: string
  /** GitHub PR number, if the change went through a PR. */
  pr?: number
  /** Optional DE/ES translations — falls back to English if absent. */
  i18n?: {
    de?: ChangelogEntryLocale
    es?: ChangelogEntryLocale
  }
}

/* ══════════════════════════════════════════════════════════
   Changelog entries — newest first
   ══════════════════════════════════════════════════════════ */

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.4.1',
    date: '2026-12-08',
    title: 'Desktop IPC and storage hardening, web security headers, WCAG 2.2 reflow fixes, and faster catalog pages',
    category: 'security',
    body: [
      'Hardened the macOS Electron desktop app with atomic `0600` config storage and schema',
      'validation (`electron/store.ts`), debounced window-bounds persistence, `event.senderFrame`',
      'IPC origin checks, `https:`/`mailto:`-only external link filtering, app-scoped desktop CSP',
      'headers, `#/editor` HashRouter route preservation across external code links, and updated',
      'packaging dependencies.',
      '',
      'On the web app, added `COOP`/`CORP` and `X-Permitted-Cross-Domain-Policies` headers plus',
      '`.well-known/security.txt`, strict runtime guards on persisted `localStorage`/Gist URLs,',
      'responsive `320 px` WCAG 1.4.10/1.4.12 reflow and `forced-colors` support, unified',
      'Zustand editor settings, prerendered HTML trimming on `/samples` and `/examples` (`< 235 KB`),',
      'and removed eager node-graph bundle preloading on public content routes.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'Desktop-IPC- und Speicher-Härtung, Web-Sicherheitsheader, WCAG-2.2-Reflow-Fixes und kompaktere Katalogseiten',
        body: [
          'Die macOS-Electron-Desktop-App nutzt jetzt atomare `0600`-Dateiberechtigungen samt',
          'Schemaprüfung für lokale Einstellungen (`electron/store.ts`), verzögertes Speichern der',
          'Fensterposition, `event.senderFrame`-Prüfung auf IPC-Kanälen, `https:`/`mailto:`-Filterung',
          'für externe Links, auf eigene App-Ursprünge begrenzte Desktop-CSP-Header sowie eine',
          'stabile `#/editor`-HashRouter-Navigation bei externen Code-Parametern und aktualisierte',
          'Build-Abhängigkeiten.',
          '',
          'In der Web-App wurden `COOP`/`CORP`- und `X-Permitted-Cross-Domain-Policies`-Header',
          'samt `.well-known/security.txt`, strikte Typ- und URL-Prüfungen für `localStorage`/',
          'Gist-Einträge, `320 px`-Reflow nach WCAG 1.4.10/1.4.12 sowie `forced-colors`-Stile,',
          'vereinheitlichte Zustand-Editor-Einstellungen, deutlich kompaktere Prerender-HTML-Dateien',
          'für `/samples` und `/examples` (`< 235 KB`) sowie das Entfernen unnötiger Graph-Chunks',
          'auf öffentlichen Seiten umgesetzt.',
        ].join('\n'),
      },
      es: {
        title: 'Endurecimiento IPC y de almacenamiento en escritorio, cabeceras web, reflow WCAG 2.2 y catálogo optimizado',
        body: [
          'La app de escritorio Electron para macOS incorpora ahora guardado atómico con permisos',
          '`0600` y validación de esquema (`electron/store.ts`), debounce al guardar geometría de',
          'ventana, validación `event.senderFrame` en canales IPC, enlaces externos restringidos a',
          '`https:`/`mailto:`, CSP acotada a orígenes propios, preservación de la ruta `#/editor` al',
          'abrir enlaces externos de código y actualización de dependencias de empaquetado.',
          '',
          'En la web se añadieron cabeceras `COOP`/`CORP` y `X-Permitted-Cross-Domain-Policies`',
          'junto a `.well-known/security.txt`, validación estricta de `localStorage` y URLs de Gist,',
          'reflow responsivo a `320 px` (WCAG 1.4.10/1.4.12) y estilos `forced-colors`, ajustes',
          'unificados del editor en Zustand, HTML prerenderizado compacto en `/samples` y',
          '`/examples` (`< 235 KB`) y eliminación de carga anticipada del grafo en rutas públicas.',
        ].join('\n'),
      },
    },
  },
  {
    version: '1.4.0',
    date: '2026-11-19',
    title: 'First-party FluidR3 GM SoundFonts, unified synth audio bus, persistent graph, and phase Clock Sync',
    category: 'release',
    body: [
      'All 125 General MIDI SoundFont instruments (`gm_*`) now load through the first-party',
      '`/soundfonts/*` proxy using the MIT-licensed `FluidR3_GM` bank pinned to upstream commit',
      '`23ca907d4370a04fd89ca483a92915e4d6159ab9` — keeping browser CSP strict with zero',
      'unconsented connections to third-party hosts, and exposing all 125 voices inside the',
      'IDE Sound Browser.',
      '',
      'MIDI keyboard input, the on-screen Synth panel, and Piano Roll note auditions now',
      'route through the single shared `AudioContext` and `masterGain`, so they respond to',
      'master volume, drive the FFT visualizers, and appear in audio recordings.',
      '',
      'In the macOS desktop app, external links opened from evaluated code now require a',
      'native confirmation dialog (`Cancel` by default), and GitHub PAT import reads directly',
      'from the OS clipboard inside the main process (`safeStorage`) without ever placing the',
      'token in the renderer DOM. Web Gist dialogs pause active playback while open.',
      '',
      'Strudel evaluation now normalizes double quotes cleanly in `samples()`, `createParams()`,',
      '`getParam()`, `setParam()`, and `onKey()` consistently across live mode, manual Run,',
      'and engine calls, adds actionable CSP/offline error hints, persists React Flow node',
      'positions per file, aligns `BroadcastChannel` Clock Sync by cycle phase and transport',
      'stop, and trims Piano Roll drag illusions down to an honest read-only view with click audition.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'Eigener FluidR3-GM-SoundFont-Proxy, gemeinsamer Synth-Audiobus, persistenter Graph und Phasen-Clock-Sync',
        body: [
          'Alle 125 General-MIDI-SoundFont-Instrumente (`gm_*`) werden jetzt DSGVO-konform über',
          'unseren First-Party-Proxy `/soundfonts/*` aus der MIT-lizenzierten `FluidR3_GM`-Bank',
          '(gepinnt auf Commit `23ca907d4370a04fd89ca483a92915e4d6159ab9`) ohne Drittanbieter-Verbindung',
          'geladen und direkt im Sound-Browser der IDE bereitgestellt.',
          '',
          'MIDI-Keyboards, das On-Screen-Synth-Panel und Piano-Roll-Vorhörnoten laufen nun über',
          'denselben gemeinsamen `AudioContext` samt `masterGain`, wodurch Master-Lautstärke,',
          'Echtzeit-Visualizer und Audio-Aufnahmen auch im Synth-Betrieb vollständig funktionieren.',
          '',
          'In der macOS-Desktop-App erfordern externe Links (`shell.openExternal`) eine native',
          'Sicherheitsabfrage (`Cancel` vorausgewählt), und GitHub-Tokens werden direkt im',
          'Hauptprozess aus der Zwischenablage eingelesen und im Schlüsselbund verschlüsselt,',
          'ohne je das Editor-DOM zu berühren; in der Web-App stoppt der Gist-Dialog laufende Loops.',
          '',
          'Zusätzlich vereinheitlicht die Strudel-Evaluierung doppelte Anführungszeichen in',
          'URL- und Parameter-Helfern über Live-Mode und Engine hinweg, liefert klare CSP-Hinweise,',
          'speichert manuelle Knotenpositionen im Node-Graph, synchronisiert Clock-Sync nach',
          'Zyklusphase sowie Transport-Stopp und bereinigt die Piano-Roll auf eine ehrliche Leseansicht.',
        ].join('\n'),
      },
      es: {
        title: 'Proxy propio para SoundFonts FluidR3 GM, bus Synth unificado, grafo persistente y Clock Sync con fase',
        body: [
          'Los 125 instrumentos General MIDI (`gm_*`) ahora cargan por el proxy propio',
          '`/soundfonts/*` usando el banco MIT `FluidR3_GM` fijado al commit',
          '`23ca907d4370a04fd89ca483a92915e4d6159ab9`, sin conexiones a servidores de terceros',
          'ni relajar la CSP y con acceso directo desde el navegador de sonidos del IDE.',
          '',
          'El teclado MIDI, el panel Synth en pantalla y la audición de notas en Piano Roll ya',
          'enrutan por el `AudioContext` y `masterGain` compartidos, respetando el volumen',
          'maestro y alimentando visualizadores FFT y grabaciones.',
          '',
          'En la app de escritorio macOS, los enlaces externos requieren confirmación nativa',
          '(`Cancel` por defecto) y el PAT de GitHub se importa desde el portapapeles directo al',
          'proceso principal (`safeStorage`) sin entrar jamás en el DOM; en web, abrir el diálogo',
          'Gist detiene la reproducción activa.',
          '',
          'La evaluación Strudel normaliza comillas en `samples()`, `createParams()`, `getParam()`,',
          '`setParam()` y `onKey()` por igual en vivo y manual, añade avisos claros ante bloqueos CSP,',
          'persiste posiciones del grafo por archivo, sincroniza fase y parada de Clock Sync entre',
          'pestañas y deja la Piano Roll como vista honesta con clic de audición.',
        ].join('\n'),
      },
    },
  },
  {
    version: '1.3.3',
    date: '2026-11-16',
    title: 'Gist uploads ask before they send, dialogs keep the keyboard, and a new app icon',
    category: 'security',
    pr: 109,
    body: [
      'The desktop app asks before it sends anything to GitHub, and the question',
      'now matches what is sent. The confirmation names the Gist that would be',
      'overwritten or says that a new one would be PUBLIC, lists the files with',
      'their size, and has Cancel as its default button. In 1.3.2 the default was',
      'the upload, so a Return typed into the editor at the wrong moment confirmed',
      'it. Storing a token asks too: evaluated pattern code could otherwise',
      'replace your token with someone else\'s without a sign. What is uploaded is',
      'rebuilt from plain text first; a file entry without content, which GitHub',
      'reads as "delete this file", is refused. Loading a Gist no longer sends',
      'your token.',
      '',
      'In the Gist dialog, Tab stays inside the dialog and Escape closes it. Both',
      'failed while its last buttons were disabled, which is how the dialog opens.',
      'If the German or Spanish language file cannot be loaded, the page now',
      'starts in English instead of staying empty.',
      '',
      'The app has a new icon, the three level bars of the Signal Room mark, in',
      'place of the lightning bolt from 1.0.0. The privacy notice now describes',
      'what the desktop app connects to on its own: the update check and the',
      'bundled samples.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'Gist-Uploads fragen vor dem Senden, Dialoge halten die Tastatur, neues App-Icon',
        body: [
          'Die Desktop-App fragt, bevor sie etwas an GitHub sendet, und die Frage passt',
          'jetzt zu dem, was gesendet wird. Die Bestätigung nennt den Gist, der',
          'überschrieben würde, oder sagt, dass ein neuer ÖFFENTLICH wäre, listet die',
          'Dateien mit ihrer Größe auf und hat Abbrechen (Cancel) als Standardschaltfläche.',
          'In 1.3.2 war das der Upload, sodass ein im falschen Moment im Editor getipptes',
          'Return ihn bestätigte. Auch das Speichern eines Tokens fragt nach:',
          'Ausgewerteter Pattern-Code konnte dein Token sonst unbemerkt durch ein fremdes',
          'ersetzen. Was hochgeladen wird, wird vorher aus reinem Text neu aufgebaut; ein',
          'Dateieintrag ohne Inhalt, den GitHub als „Datei löschen“ liest, wird abgelehnt.',
          'Beim Laden eines Gists wird dein Token nicht mehr mitgeschickt.',
          '',
          'Im Gist-Dialog bleibt Tab im Dialog und Escape schließt ihn. Beides versagte,',
          'solange die letzten Schaltflächen deaktiviert waren, und so öffnet sich der',
          'Dialog. Lässt sich die deutsche oder spanische Sprachdatei nicht laden, startet',
          'die Seite jetzt auf Englisch, statt leer zu bleiben.',
          '',
          'Die App hat ein neues Icon, die drei Pegelbalken der Signal-Room-Marke,',
          'anstelle des Blitzes aus 1.0.0. Die Datenschutzerklärung beschreibt jetzt,',
          'womit sich die Desktop-App von sich aus verbindet: Update-Prüfung und',
          'mitgelieferte Samples.',
        ].join('\n'),
      },
      es: {
        title: 'Los Gists preguntan antes de enviar, los diálogos retienen el teclado y hay icono nuevo',
        body: [
          'La aplicación de escritorio pregunta antes de enviar algo a GitHub, y la',
          'pregunta ahora corresponde a lo que se envía. La confirmación nombra el Gist',
          'que se sobrescribiría o avisa de que el nuevo sería PÚBLICO, lista los',
          'archivos con su tamaño y tiene Cancelar (Cancel) como botón por defecto. En',
          '1.3.2 el botón por defecto era la subida, así que un Return tecleado en el',
          'editor en mal momento la confirmaba. Guardar un token también pregunta: el',
          'código evaluado podía sustituir tu token por el de otra persona sin que se',
          'notara. Lo que se sube se reconstruye antes como texto plano; una entrada de',
          'archivo sin contenido, que GitHub interpreta como «borrar este archivo», se',
          'rechaza. Cargar un Gist ya no envía tu token.',
          '',
          'En el diálogo de Gist, Tab se queda dentro del diálogo y Escape lo cierra. Las',
          'dos cosas fallaban mientras sus últimos botones estaban deshabilitados, que es',
          'como se abre. Si el archivo de idioma alemán o español no se puede cargar, la',
          'página arranca en inglés en vez de quedarse vacía.',
          '',
          'La aplicación tiene icono nuevo, las tres barras de nivel de la marca Signal',
          'Room, en lugar del rayo de 1.0.0. El aviso de privacidad describe ahora a qué',
          'se conecta la aplicación de escritorio por su cuenta: la comprobación de',
          'actualizaciones y los samples incluidos.',
        ].join('\n'),
      },
    },
  },
  {
    version: '1.3.2',
    date: '2026-11-15',
    title: 'Credential isolation, Electron fuses, WCAG 2.2 AA, and first-party sample proxy',
    category: 'security',
    pr: 105,
    body: [
      'GitHub Personal Access Tokens are no longer stored in browser Web Storage.',
      'In the desktop app, Gist publishing now runs in the Electron Main Process',
      'using OS keychain encryption (safeStorage) behind a native confirmation',
      'dialog, so evaluated pattern code never touches your token.',
      '',
      'Patterns opened from shared URLs, public Gists, or .lmc files now pause',
      'behind a modal confirmation gate with the workspace marked inert until',
      'you review and accept them. Packaged desktop binaries burn Electron V1',
      'security fuses (disabling ELECTRON_RUN_AS_NODE, --inspect, and unpacked',
      'code loading), cap .lmc project reads at 5 MB, rate-limit external links,',
      'and ship a visible macOS menu-bar template icon with minimizeToTray off',
      'by default and Cmd+, wired to Settings.',
      '',
      'Dirt-Samples (218 banks) now load from a local manifest and a first-party',
      '/dirt-samples/ proxy pinned to an immutable commit SHA — avoiding direct',
      'connections from visitor IPs to GitHub servers and unauthenticated API',
      'rate limits. Also included: live-safe Service Worker updates, WCAG 2.2 AA',
      'focus/dialog/landmark accessibility, lazy DE/ES locale chunks, and full',
      'SSR prerendering across all 78 routes.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'Token-Isolierung, Electron-Fuses, WCAG 2.2 AA und eigener Sample-Proxy',
        body: [
          'GitHub-Tokens werden im Browser nicht mehr im Web Storage abgelegt. In der',
          'Desktop-App läuft die Gist-Veröffentlichung jetzt im Electron-Main-Prozess',
          'mit Schlüsselbund-Verschlüsselung (safeStorage) und nativem Bestätigungsdialog,',
          'sodass ausgewerteter Pattern-Code keinen Zugriff auf dein Token hat.',
          '',
          'Patterns aus geteilten Links, öffentlichen Gists oder .lmc-Dateien öffnen',
          'zuerst einen modalen Prüfhinweis, während der Arbeitsbereich inert bleibt.',
          'Paketierte Desktop-Builds brennen die Electron-V1-Sicherheitsfuses',
          '(kein ELECTRON_RUN_AS_NODE, kein --inspect, Laden ausschließlich aus app.asar),',
          'begrenzen .lmc-Dateien auf 5 MB, drosseln externe Links und liefern ein',
          'sichtbares macOS-Menüleisten-Icon (minimizeToTray standardmäßig aus,',
          'Cmd+, öffnet direkt die Einstellungen).',
          '',
          'Die 218 Dirt-Samples-Bänke laden jetzt über ein lokales Manifest und einen',
          'eigenen /dirt-samples/-Proxy auf einem festen Commit-SHA — ohne direkte',
          'IP-Übertragung an GitHub-Server oder API-Ratenlimits. Außerdem enthalten:',
          'unterbrechungsfreie Service-Worker-Updates, WCAG-2.2-AA-Barrierefreiheit,',
          'verzögert geladene DE/ES-Sprachpakete und SSR-Prerendering aller 78 Routen.',
        ].join('\n'),
      },
      es: {
        title: 'Aislamiento de credenciales, Electron fuses, WCAG 2.2 AA y proxy propio de samples',
        body: [
          'Los tokens de GitHub ya no se guardan en Web Storage del navegador. En la',
          'aplicación de escritorio, la publicación en Gist se ejecuta en el proceso',
          'principal de Electron cifrada con el llavero del sistema (safeStorage) y',
          'confirmación nativa, de modo que el código evaluado nunca accede al token.',
          '',
          'Los patrones cargados desde enlaces compartidos, Gists públicos o archivos',
          '.lmc quedan bloqueados tras un diálogo modal con el espacio de trabajo en',
          'modo inert hasta que los aceptas. Los binarios de escritorio queman los',
          'fuses de seguridad V1 de Electron (desactivando ELECTRON_RUN_AS_NODE,',
          '--inspect y código fuera de app.asar), limitan proyectos .lmc a 5 MB y',
          'añaden icono real en la barra de menús de macOS (minimizeToTray desactivado',
          'por defecto y Cmd+, conectado a Ajustes).',
          '',
          'Los 218 bancos de Dirt-Samples cargan mediante manifiesto local y proxy',
          'propio /dirt-samples/ fijado a un commit SHA inmutable, sin conexiones',
          'directas de IPs a GitHub ni límites de API. Incluye además Service Worker',
          'seguro en directo, accesibilidad WCAG 2.2 AA, carga diferida DE/ES y',
          'prerenderizado SSR de las 78 rutas.',
        ].join('\n'),
      },
    },
  },
  {
    version: '1.3.1',
    date: '2026-08-17',
    title: 'A failed update always says so now',
    category: 'bugfix',
    body: [
      '1.3.0 added a dialog for updates that fail after being announced, but it',
      'decided whether to speak from the CATEGORY of the error. An end-to-end run',
      'found the hole: the app downloaded 1.3.0, verified it, offered the restart,',
      'and then could not replace itself — an error nobody had enumerated, so it',
      'fell through and the user was told nothing. Exactly the silence 1.3.0 was',
      'meant to end.',
      '',
      'The decision now depends on how far the update got. Once the restart has',
      'been offered, any later failure is reported, recognised or not.',
      '',
      'Being unable to replace the app is now its own case with its own advice.',
      'The first diagnosis was wrong and measurement corrected it: moving the app',
      'into Applications changed nothing. What blocked it was a leftover updater',
      'folder owned by another user, which the message now names, with the command',
      'to remove it. The app being on a read-only volume is a second, independent',
      'cause and is still covered. The message is matched on the part the system',
      'writes in English, since the rest arrives in the system language.',
    ].join('\n'),
  },
  {
    version: '1.3.0',
    date: '2026-08-17',
    title: 'Named parameters are live, MIDI Learn drives them, and Strudel gets a real graph',
    category: 'feature',
    body: [
      'createParams() returned a plain number snapshotted at evaluation time, so',
      'setParam() changed a value the running pattern never read again. It now',
      'returns a Strudel ref, which is queried every cycle — the pattern picks up',
      'the new value without being re-evaluated.',
      '',
      'The documented "or via MIDI CC mapping" half did not exist: MIDI Learn',
      'stored a parameter-to-CC map that nothing read, so finishing the Learn flow',
      'left the knob controlling nothing. Learned mappings are now applied from the',
      'same CC stream the synth panel uses, and you choose which parameter to map',
      'instead of everything landing on lpf.',
      '',
      'The node graph no longer shows an empty state for Strudel. A pattern is one',
      'expression but not a flat one: $: voices run in parallel, a chain of calls is',
      'ordered, and stack() mixes independent branches. All four engines are now',
      'laid out in columns by signal depth, so an edge always points forward.',
      '',
      'The Strudel and MIDI graphs are views — their code cannot be reassembled',
      'from node snippets, and the canvas says so rather than swallowing drags.',
      '',
      'A failed update no longer looks like a working one. On macOS the "restart',
      'now?" prompt appears before the new build has been validated; if validation',
      'then fails, the restart button used to do nothing at all and retry silently',
      'on every quit. Terminal failures now explain themselves and offer the',
      'download page.',
    ].join('\n'),
  },
  {
    version: '1.2.0',
    date: '2026-08-17',
    title: 'Security release — arbitrary file write, navigation and permission guards',
    category: 'security',
    body: [
      'SECURITY: every previous desktop build could be made to write an attacker-',
      'chosen file anywhere under the home directory. This app evaluates shared',
      'patterns by design, so a share link plus one Run was enough to drop a',
      'payload into a shell profile or a launch agent. All earlier release',
      'binaries have been withdrawn; update to 1.2.0.',
      '',
      'Removed the dialog-free write path entirely — it had no callers, and every',
      'real save already goes through the native dialog. Reveal-in-Finder now',
      'validates against paths the user actually chose rather than a directory',
      'prefix, which also fixes a guard that was inert on Windows.',
      '',
      'Added a will-navigate guard so evaluated code cannot hand the preload',
      'bridge to a remote origin, and a permission handler that allows only MIDI',
      'and fullscreen. Dropped the microphone and dyld entitlements, which nothing',
      'used. Electron 41.2.0 to 41.10.5, closing a context-isolation bypass that',
      'specifically affects apps exposing promise-returning contextBridge methods.',
      '',
      'The packaged app also shipped with no Content-Security-Policy at all: the',
      'header-based policy never applied under file://. It now ships as a meta tag',
      'derived from the web policy.',
      '',
      'Playback fixes in the same release: Run played only the last layer of any',
      'multi-layer session, five bundled examples threw on load, and recording a',
      'Strudel session captured silence. Adds session autosave with crash',
      'recovery, a working application menu, .lmc file association, transport BPM',
      'for the Strudel engine, working solo/mute shortcuts, automatic MIDI device',
      'profiles, and audio export.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'Sicherheitsrelease — beliebiger Dateizugriff, Navigations- und Berechtigungsschutz',
        body: [
          'SICHERHEIT: Alle bisherigen Desktop-Builds konnten dazu gebracht werden,',
          'eine vom Angreifer gewählte Datei irgendwo im Benutzerverzeichnis zu',
          'schreiben. Die App wertet geteilte Patterns bauartbedingt aus, ein',
          'Share-Link plus ein Klick auf Run genügte. Alle älteren Release-Binaries',
          'wurden zurückgezogen; bitte auf 1.2.0 aktualisieren.',
          '',
          'Der dialogfreie Schreibpfad wurde entfernt, ein will-navigate-Schutz und',
          'ein Berechtigungs-Handler ergänzt, ungenutzte Mikrofon-Entitlements',
          'gestrichen und Electron auf 41.10.5 aktualisiert. Der paketierte Build',
          'hatte zudem gar keine CSP — die Header-Variante greift unter file:// nicht.',
          '',
          'Ebenfalls behoben: Run spielte nur die letzte Ebene mehrschichtiger',
          'Sessions, fünf mitgelieferte Beispiele brachen ab, und Aufnahmen einer',
          'Strudel-Session waren stumm. Neu: Autosave mit Wiederherstellung,',
          'funktionierendes Anwendungsmenü, .lmc-Dateizuordnung, BPM für die',
          'Strudel-Engine, Solo/Mute-Kürzel, MIDI-Geräteprofile und Audio-Export.',
        ].join('\n'),
      },
      es: {
        title: 'Versión de seguridad — escritura arbitraria de ficheros, guardas de navegación y permisos',
        body: [
          'SEGURIDAD: todas las versiones de escritorio anteriores podían ser',
          'inducidas a escribir un fichero elegido por un atacante en cualquier',
          'punto del directorio del usuario. La app evalúa patrones compartidos por',
          'diseño, así que bastaba un enlace y un clic en Run. Todos los binarios',
          'anteriores fueron retirados; actualiza a 1.2.0.',
          '',
          'Se eliminó la ruta de escritura sin diálogo, se añadió una guarda',
          'will-navigate y un gestor de permisos, se quitaron entitlements de',
          'micrófono sin uso y se actualizó Electron a 41.10.5. El build empaquetado',
          'además no llevaba ninguna CSP: la vía por cabecera no aplica bajo file://.',
          '',
          'También corregido: Run reproducía sólo la última capa de las sesiones',
          'multicapa, cinco ejemplos incluidos fallaban, y grabar una sesión de',
          'Strudel capturaba silencio. Nuevo: autoguardado con recuperación, menú de',
          'aplicación funcional, asociación de ficheros .lmc, BPM para el motor',
          'Strudel, atajos de solo/mute, perfiles MIDI y exportación de audio.',
        ].join('\n'),
      },
    },
  },

  /* ── Synth UI: Phase 1 + Phase 2 ────────────────────── */

  {
    date: '2026-04-12',
    title: 'Synth UI Phase 2 — Knob, FilterCurve, FilterControl',
    category: 'feature',
    body: [
      'Added three new components: a Knob atom (SVG 270° arc, pointer-drag coarse,',
      'Shift+drag fine, double-click reset), a FilterCurve atom (Canvas frequency',
      'response 20Hz–20kHz log scale, colors from CSS design tokens), and a',
      'FilterControl molecule (cutoff + resonance knobs, LP/HP/BP/Notch type',
      'buttons, live curve). Audio path: a BiquadFilterNode is inserted per-note',
      'in playOscillatorNote via setLmcFilter (window.__lmcSetFilter). Zustand',
      'stores synthFilterType, synthFilterCutoff, synthFilterResonance.',
      '19 new tests across 3 test files.',
    ].join('\n'),
    pr: 46,
    i18n: {
      de: {
        title: 'Synth UI Phase 2 — Knob, FilterCurve, FilterControl',
        body: [
          'Drei neue Komponenten: ein Knob-Atom (SVG-270°-Bogen, Zeiger-Drag grob,',
          'Shift+Drag fein, Doppelklick-Reset), ein FilterCurve-Atom (Canvas-Frequenzgang',
          '20Hz–20kHz logarithmisch, Farben aus CSS-Design-Tokens) und ein FilterControl-Molekül',
          '(Cutoff + Resonanz-Knobs, LP/HP/BP/Notch-Typbuttons, Live-Kurve).',
          'Audiokette: Pro Note wird ein BiquadFilterNode in playOscillatorNote',
          'über setLmcFilter (window.__lmcSetFilter) eingefügt. Zustand speichert',
          'synthFilterType, synthFilterCutoff, synthFilterResonance.',
          '19 neue Tests in 3 Testdateien.',
        ].join('\n'),
      },
      es: {
        title: 'Synth UI Fase 2 — Knob, FilterCurve, FilterControl',
        body: [
          'Tres nuevos componentes: átomo Knob (arco SVG 270°, arrastre grueso,',
          'Shift+arrastre fino, doble clic para reset), átomo FilterCurve (Canvas de',
          'respuesta en frecuencia 20Hz–20kHz escala logarítmica, colores de tokens CSS)',
          'y molécula FilterControl (knobs de cutoff + resonancia, botones LP/HP/BP/Notch,',
          'curva en vivo). Ruta de audio: se inserta un BiquadFilterNode por nota en',
          'playOscillatorNote vía setLmcFilter (window.__lmcSetFilter). Zustand almacena',
          'synthFilterType, synthFilterCutoff, synthFilterResonance.',
          '19 nuevos tests en 3 archivos.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-12',
    title: 'Synth UI Phase 1 — VirtualKeyboard, OscillatorSelector, SynthPanel',
    category: 'feature',
    body: [
      'Added an on-screen virtual keyboard and synth controls panel.',
      'VirtualKeyboard atom: 2-octave piano, QWERTY key mapping (a/w/s/e/d…),',
      'velocity from Y-position. OscillatorSelector molecule: 4 waveform radio',
      'buttons (sine/saw/square/triangle). SynthPanel organism: collapsible panel',
      'shown when a MIDI device is connected. WaveformIcon atom: SVG path icons',
      'for waveform types. Physical MIDI keyboard and VirtualKeyboard share the',
      'same playOscillatorNote path via window.__lmcPlayNote.',
      '15 new tests across 4 test files.',
    ].join('\n'),
    pr: 45,
    i18n: {
      de: {
        title: 'Synth UI Phase 1 — VirtualKeyboard, OscillatorSelector, SynthPanel',
        body: [
          'Bildschirm-Klaviatur und Synthsteuerungsbereich hinzugefügt.',
          'VirtualKeyboard-Atom: 2-Oktaven-Klavier, QWERTY-Tastaturbelegung (a/w/s/e/d…),',
          'Anschlagstärke aus der Y-Position. OscillatorSelector-Molekül: 4 Wellenform-',
          'Radiobuttons (Sinus/Sägezahn/Rechteck/Dreieck). SynthPanel-Organismus:',
          'einklappbares Panel, das bei verbundenem MIDI-Gerät erscheint.',
          'WaveformIcon-Atom: SVG-Pfad-Icons für Wellenformen.',
          'Physische MIDI-Tastatur und VirtualKeyboard teilen denselben',
          'playOscillatorNote-Pfad via window.__lmcPlayNote.',
          '15 neue Tests in 4 Testdateien.',
        ].join('\n'),
      },
      es: {
        title: 'Synth UI Fase 1 — VirtualKeyboard, OscillatorSelector, SynthPanel',
        body: [
          'Teclado virtual en pantalla y panel de controles de síntesis.',
          'Átomo VirtualKeyboard: piano de 2 octavas, mapeo QWERTY (a/w/s/e/d…),',
          'velocidad por posición Y. Molécula OscillatorSelector: 4 botones de tipo',
          'de onda (seno/sierra/cuadrada/triángulo). Organismo SynthPanel: panel',
          'plegable que aparece al conectar un dispositivo MIDI.',
          'Átomo WaveformIcon: iconos SVG para los tipos de onda.',
          'El teclado MIDI físico y el VirtualKeyboard comparten el mismo camino',
          'playOscillatorNote vía window.__lmcPlayNote.',
          '15 nuevos tests en 4 archivos.',
        ].join('\n'),
      },
    },
  },

  /* ── v1.0.2 sprint: MIDI keyboard + Strudel parity ───── */

  {
    version: '1.0.2',
    date: '2026-04-11',
    title: 'MIDI keyboard input via @strudel/midi CDN',
    category: 'feature',
    body: [
      'Added full MIDI keyboard support through `@strudel/midi` loaded via CDN.',
      'The `midin()` and `midikeys()` functions are now available in the REPL scope.',
      'Getting there required 6 PRs (#39-#44): the core challenge was that bare',
      'module specifiers cannot resolve inside the eval sandbox, so the final',
      'solution loads the package through `REPL.evaluate()` which places the',
      'symbols in the correct Strudel scope.',
    ].join('\n'),
    pr: 43,
    i18n: {
      de: {
        title: 'MIDI-Keyboard-Eingabe via @strudel/midi CDN',
        body: [
          'Vollständige MIDI-Keyboard-Unterstützung über per CDN geladenes `@strudel/midi`.',
          'Die Funktionen `midin()` und `midikeys()` stehen jetzt im REPL-Scope zur Verfügung.',
          'Der Weg dorthin erforderte 6 PRs (#39–#44): Die Kernherausforderung war,',
          'dass nackte Modulspezifizierer im Eval-Sandbox nicht auflösen können.',
          'Die finale Lösung lädt das Paket über `REPL.evaluate()`, was die Symbole',
          'in den richtigen Strudel-Scope platziert.',
        ].join('\n'),
      },
      es: {
        title: 'Entrada de teclado MIDI vía CDN @strudel/midi',
        body: [
          'Soporte completo de teclado MIDI a través de `@strudel/midi` cargado vía CDN.',
          'Las funciones `midin()` y `midikeys()` están ahora disponibles en el ámbito REPL.',
          'El camino requirió 6 PRs (#39–#44): el reto principal fue que los módulos',
          'bare no se resuelven dentro del sandbox eval. La solución final carga el',
          'paquete a través de `REPL.evaluate()` que coloca los símbolos en el ámbito',
          'Strudel correcto.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-11',
    title: 'Full Strudel feature parity',
    category: 'feature',
    body: [
      'Complete Strudel parity: slider with `sliderWithID` exposed globally,',
      'inline visualizer widgets (`_pianoroll`, `_scope`), xen/microtonal,',
      'soundfonts, OSC, serial, `onKey`, `createParams`, clock sync for',
      'multi-tab jam sessions, `_$:` muting syntax, and all `all()` transforms.',
    ].join('\n'),
    pr: 27,
    i18n: {
      de: {
        title: 'Vollständige Strudel-Funktionsparität',
        body: [
          'Komplette Strudel-Parität: Slider mit global verfügbarem `sliderWithID`,',
          'Inline-Visualizer-Widgets (`_pianoroll`, `_scope`), Xen/Mikrotonalik,',
          'Soundfonts, OSC, Seriell, `onKey`, `createParams`, Takt-Sync für',
          'Multi-Tab-Jamsessions, `_$:`-Stummschaltungssyntax und alle `all()`-Transformationen.',
        ].join('\n'),
      },
      es: {
        title: 'Paridad completa de funciones con Strudel',
        body: [
          'Paridad completa con Strudel: slider con `sliderWithID` expuesto globalmente,',
          'widgets de visualizador en línea (`_pianoroll`, `_scope`), xen/microtonal,',
          'soundfonts, OSC, serial, `onKey`, `createParams`, sincronización de reloj',
          'para sesiones multipestaña, sintaxis de silenciamiento `_$:` y todas',
          'las transformaciones `all()`.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-11',
    title: '190+ code examples across all engines',
    category: 'content',
    body: [
      'The example library now contains over 190 patterns: 7 MIDI input,',
      '9 synth sound design, 13 test patterns (slider, pianoroll, scope,',
      'samples, layers, filter, trance, blues, ambient, chiptune, euclidean),',
      'plus the original collection covering Strudel, Tone.js, Web Audio,',
      'and MIDI output.',
    ].join('\n'),
    pr: 34,
    i18n: {
      de: {
        title: 'Über 190 Code-Beispiele für alle Engines',
        body: [
          'Die Beispielbibliothek enthält jetzt über 190 Muster: 7 MIDI-Eingabe,',
          '9 Synthklang-Design, 13 Testmuster (Slider, Pianoroll, Scope, Samples,',
          'Schichten, Filter, Trance, Blues, Ambient, Chiptune, Euklid),',
          'plus die ursprüngliche Sammlung für Strudel, Tone.js, Web Audio',
          'und MIDI-Ausgabe.',
        ].join('\n'),
      },
      es: {
        title: 'Más de 190 ejemplos de código para todos los motores',
        body: [
          'La biblioteca de ejemplos ahora contiene más de 190 patrones: 7 de entrada MIDI,',
          '9 de diseño de sonido sintetizado, 13 patrones de prueba (slider, pianoroll,',
          'scope, samples, capas, filtro, trance, blues, ambient, chiptune, euclidean),',
          'más la colección original de Strudel, Tone.js, Web Audio y salida MIDI.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-11',
    title: 'DAW-quality piano roll rewrite',
    category: 'feature',
    body: [
      'Rewrote the piano roll from scratch to match DAW standards.',
      'Scrolling timeline, velocity-mapped colors, note labels,',
      'zoom controls, and a dark theme that integrates with the',
      'editor color scheme via `var(--color-*)` tokens.',
    ].join('\n'),
    pr: 17,
    i18n: {
      de: {
        title: 'DAW-qualitative Piano-Roll-Neuentwicklung',
        body: [
          'Das Piano-Roll von Grund auf neu geschrieben für DAW-Standard.',
          'Scrollende Timeline, geschwindigkeitsmappierte Farben, Notenbeschriftungen,',
          'Zoom-Steuerung und ein dunkles Design, das über `var(--color-*)`-Tokens',
          'in das Editor-Farbschema integriert ist.',
        ].join('\n'),
      },
      es: {
        title: 'Reescritura del piano roll con calidad DAW',
        body: [
          'El piano roll fue reescrito desde cero para cumplir estándares DAW.',
          'Timeline con desplazamiento, colores mapeados por velocidad, etiquetas',
          'de notas, controles de zoom y un tema oscuro integrado con el esquema',
          'de color del editor via tokens `var(--color-*)`.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-10',
    title: '7 visualizers: punchcard, spiral, pitchwheel added',
    category: 'feature',
    body: [
      'The visualizer dashboard now has 7 Canvas 2D renderers:',
      'waveform, spectrum, timeline (shipped in v1.0.0), plus new',
      'punchcard (PR #18), spiral and pitchwheel (PR #21).',
      'All draw at 60fps using `requestAnimationFrame` and share',
      'a single `AnalyserNode` tap.',
    ].join('\n'),
    pr: 21,
    i18n: {
      de: {
        title: '7 Visualizer: Punchcard, Spiral, Pitchwheel hinzugefügt',
        body: [
          'Das Visualizer-Dashboard hat jetzt 7 Canvas-2D-Renderer:',
          'Waveform, Spectrum, Timeline (in v1.0.0 geliefert), plus neues',
          'Punchcard (PR #18), Spiral und Pitchwheel (PR #21).',
          'Alle zeichnen mit 60fps via `requestAnimationFrame` und teilen',
          'einen einzigen `AnalyserNode`-Tap.',
        ].join('\n'),
      },
      es: {
        title: '7 visualizadores: Punchcard, Spiral, Pitchwheel añadidos',
        body: [
          'El panel de visualizadores ahora tiene 7 renderizadores Canvas 2D:',
          'waveform, spectrum, timeline (incluidos en v1.0.0), más los nuevos',
          'punchcard (PR #18), spiral y pitchwheel (PR #21).',
          'Todos dibujan a 60fps con `requestAnimationFrame` y comparten',
          'un único tap `AnalyserNode`.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-10',
    title: 'Settings panel with 4 themes, vim mode, zen mode',
    category: 'feature',
    body: [
      'New settings panel with 4 editor themes, configurable font size,',
      'vim keybindings toggle, zen mode (distraction-free fullscreen),',
      'and persistent preference storage via `localStorage`.',
    ].join('\n'),
    pr: 22,
    i18n: {
      de: {
        title: 'Einstellungsbereich mit 4 Themes, Vim-Modus, Zen-Modus',
        body: [
          'Neuer Einstellungsbereich mit 4 Editor-Themes, konfigurierbarer Schriftgröße,',
          'Vim-Tastaturkürzeln, Zen-Modus (ablenkungsfreier Vollbildmodus) und',
          'dauerhafter Präferenzspeicherung via `localStorage`.',
        ].join('\n'),
      },
      es: {
        title: 'Panel de ajustes con 4 temas, modo Vim, modo Zen',
        body: [
          'Nuevo panel de ajustes con 4 temas de editor, tamaño de fuente configurable,',
          'atajos de teclado Vim, modo Zen (pantalla completa sin distracciones) y',
          'almacenamiento persistente de preferencias vía `localStorage`.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-10',
    title: 'Console panel, sample import, gamepad API',
    category: 'feature',
    body: [
      'Added three new modules: a console panel for `console.log` output',
      'from evaluated code, a drag-and-drop sample import zone for custom',
      'audio files, and Gamepad API bindings for hardware controller input.',
    ].join('\n'),
    pr: 20,
    i18n: {
      de: {
        title: 'Konsolenbereich, Sample-Import, Gamepad-API',
        body: [
          'Drei neue Module hinzugefügt: ein Konsolenbereich für `console.log`-Ausgaben',
          'aus ausgewertetem Code, eine Drag-and-Drop-Sample-Importzone für eigene',
          'Audiodateien und Gamepad-API-Bindungen für Hardware-Controller-Eingaben.',
        ].join('\n'),
      },
      es: {
        title: 'Panel de consola, importación de samples, API Gamepad',
        body: [
          'Tres nuevos módulos: un panel de consola para la salida `console.log`',
          'del código evaluado, una zona de importación de samples por arrastrar',
          'y soltar para archivos de audio personalizados y enlaces a la API Gamepad',
          'para entrada de controladores de hardware.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-11',
    title: 'Solo/mute keyboard shortcuts',
    category: 'feature',
    body: [
      'Solo and mute shortcuts wired into the editor.',
      'Uses the Strudel `_$:` muting syntax under the hood.',
      'Part of the full wiring sprint that also connected',
      '`@strudel/draw`, font size, word wrap, and flash field.',
    ].join('\n'),
    pr: 25,
    i18n: {
      de: {
        title: 'Solo/Stummschalten-Tastaturkürzel',
        body: [
          'Solo- und Stummschalten-Kürzel im Editor verknüpft.',
          'Verwendet intern die Strudel-`_$:`-Stummschaltungssyntax.',
          'Teil des vollständigen Verdrahtungssprints, der auch `@strudel/draw`,',
          'Schriftgröße, Zeilenumbruch und Flash-Feld verbunden hat.',
        ].join('\n'),
      },
      es: {
        title: 'Atajos de teclado para solo y silencio',
        body: [
          'Atajos de solo y silenciamiento integrados en el editor.',
          'Usa la sintaxis de silenciamiento `_$:` de Strudel internamente.',
          'Parte del sprint de conexión completa que también integró `@strudel/draw`,',
          'tamaño de fuente, ajuste de línea y campo flash.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-11',
    title: 'Clock sync for multi-tab jam sessions',
    category: 'feature',
    body: [
      'Strudel `createParams` and clock sync allow multiple browser',
      'tabs to lock to the same tempo. This is the foundation for',
      'collaborative live coding sessions across windows.',
    ].join('\n'),
    pr: 27,
    i18n: {
      de: {
        title: 'Taktsync für Multi-Tab-Jamsessions',
        body: [
          'Strudel `createParams` und Taktsync ermöglichen es mehreren Browser-Tabs,',
          'sich auf dasselbe Tempo einzustellen. Das ist die Grundlage für',
          'kollaborative Live-Coding-Sessions über mehrere Fenster.',
        ].join('\n'),
      },
      es: {
        title: 'Sincronización de reloj para sesiones en múltiples pestañas',
        body: [
          'Strudel `createParams` y la sincronización de reloj permiten que múltiples',
          'pestañas del navegador se bloqueen en el mismo tempo. Esta es la base',
          'para sesiones de live coding colaborativas entre ventanas.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-11',
    title: 'CSP fix for AudioWorklet and inline widgets',
    category: 'bugfix',
    body: [
      'Fixed Content Security Policy to allow `data:` URIs required by',
      'the Strudel AudioWorklet. Also wired inline widget methods',
      '(`pianoroll`, `scope`, `slider`) onto `Pattern.prototype` so',
      'they resolve correctly in the eval sandbox.',
    ].join('\n'),
    pr: 30,
    i18n: {
      de: {
        title: 'CSP-Fix für AudioWorklet und Inline-Widgets',
        body: [
          'Content Security Policy korrigiert, um `data:`-URIs für das Strudel-AudioWorklet',
          'zu erlauben. Außerdem wurden Inline-Widget-Methoden (`pianoroll`, `scope`, `slider`)',
          'auf `Pattern.prototype` verdrahtet, damit sie im Eval-Sandbox korrekt auflösen.',
        ].join('\n'),
      },
      es: {
        title: 'Corrección de CSP para AudioWorklet y widgets en línea',
        body: [
          'Corregida la Content Security Policy para permitir URIs `data:` requeridos',
          'por el AudioWorklet de Strudel. También se conectaron los métodos de widget',
          'en línea (`pianoroll`, `scope`, `slider`) a `Pattern.prototype` para que',
          'se resuelvan correctamente en el sandbox de evaluación.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-11',
    title: 'Live mode 150ms, download code, MIDI CC monitor',
    category: 'feature',
    body: [
      'Live evaluation debounce reduced to 150ms for near-instant',
      'feedback. Added code download as `.strudel` file and a MIDI',
      'panel showing real-time CC values from connected controllers.',
    ].join('\n'),
    pr: 31,
    i18n: {
      de: {
        title: 'Live-Modus 150ms, Code-Download, MIDI-CC-Monitor',
        body: [
          'Live-Auswertungs-Debounce auf 150ms reduziert für nahezu sofortiges Feedback.',
          'Code-Download als `.strudel`-Datei hinzugefügt und ein MIDI-Panel,',
          'das Echtzeit-CC-Werte von angeschlossenen Controllern anzeigt.',
        ].join('\n'),
      },
      es: {
        title: 'Modo en vivo 150ms, descarga de código, monitor MIDI CC',
        body: [
          'Debounce de evaluación en vivo reducido a 150ms para retroalimentación',
          'casi instantánea. Descarga de código como archivo `.strudel` y panel MIDI',
          'que muestra valores CC en tiempo real de los controladores conectados.',
        ].join('\n'),
      },
    },
  },

  /* ── 43 curated sessions ─────────────────────────────── */

  {
    date: '2026-04-10',
    title: '43 curated sessions across 10 genres',
    category: 'content',
    body: [
      'Built a library of 43 AI-composed live coding sessions spanning',
      '10 genre categories: Ambient, Blues, Deep Work, Dub, Electronic,',
      'Lo-Fi, Narrative, Retro, Techno, and Trance. Each session has',
      'composer notes, movement breakdowns, BPM, and duration metadata.',
      'Sessions are filterable by genre, searchable, and sortable.',
    ].join('\n'),
    pr: 16,
    i18n: {
      de: {
        title: '43 kuratierte Sessions in 10 Genres',
        body: [
          'Eine Bibliothek mit 43 KI-komponierten Live-Coding-Sessions in 10 Genre-',
          'Kategorien erstellt: Ambient, Blues, Deep Work, Dub, Electronic, Lo-Fi,',
          'Narrative, Retro, Techno und Trance. Jede Session hat Komponistennotizen,',
          'Abschnittsgliederungen, BPM und Dauermetadaten.',
          'Sessions sind nach Genre filterbar, durchsuchbar und sortierbar.',
        ].join('\n'),
      },
      es: {
        title: '43 sesiones seleccionadas en 10 géneros',
        body: [
          'Biblioteca de 43 sesiones de live coding compuestas por IA en 10 categorías:',
          'Ambient, Blues, Deep Work, Dub, Electronic, Lo-Fi, Narrative, Retro, Techno',
          'y Trance. Cada sesión incluye notas del compositor, desglose de movimientos,',
          'BPM y metadatos de duración.',
          'Las sesiones son filtrables por género, buscables y ordenables.',
        ].join('\n'),
      },
    },
  },

  /* ── v1.0.2 release ──────────────────────────────────── */

  {
    version: '1.0.2',
    date: '2026-04-09',
    title: 'v1.0.2 — Sessions, i18n, Electron UX fixes',
    category: 'release',
    body: [
      'Sessions collection with curated AI-composed live coding pieces.',
      'i18n translations for Sessions pages (DE/EN/ES). Shared SiteNav',
      'extraction. Editor handoff via router state instead of URL hash.',
      'Electron UX: hide Download CTA in desktop app, fix window chrome',
      'and updater ASI crash, fix black screen (allow-jit entitlement).',
    ].join('\n'),
    i18n: {
      de: {
        title: 'v1.0.2 — Sessions, i18n, Electron UX-Fixes',
        body: [
          'Sessions-Sammlung mit kuratierten KI-komponierten Live-Coding-Stücken.',
          'i18n-Übersetzungen für Sessions-Seiten (DE/EN/ES). Gemeinsame SiteNav-',
          'Extraktion. Editor-Übergabe via Router-Status statt URL-Hash.',
          'Electron-UX: Download-CTA in Desktop-App ausblenden, Fensterchrom und',
          'Updater-ASI-Absturz beheben, Schwarzen Bildschirm beheben (allow-jit).',
        ].join('\n'),
      },
      es: {
        title: 'v1.0.2 — Sesiones, i18n, correcciones de UX en Electron',
        body: [
          'Colección de sesiones con piezas de live coding compuestas por IA.',
          'Traducciones i18n para páginas de Sesiones (DE/EN/ES). Extracción',
          'de SiteNav compartida. Transferencia al editor vía estado del router',
          'en lugar de hash URL. Electron UX: ocultar CTA de descarga en app',
          'de escritorio, corregir cromo de ventana, bloqueo ASI del actualizador',
          'y pantalla negra (permiso allow-jit).',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-09',
    title: 'i18n: Sessions pages translated to DE/EN/ES',
    category: 'feature',
    body: [
      'All hardcoded strings in the Sessions listing and detail pages',
      'are now pulled from the i18n namespace `sessions.*`, with full',
      'German, English, and Spanish translations.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'i18n: Sessions-Seiten auf DE/EN/ES übersetzt',
        body: [
          'Alle hartkodierten Zeichenketten in den Sessions-Liste- und -Detail-Seiten',
          'werden jetzt aus dem i18n-Namespace `sessions.*` geladen,',
          'mit vollständigen deutschen, englischen und spanischen Übersetzungen.',
        ].join('\n'),
      },
      es: {
        title: 'i18n: páginas de Sesiones traducidas a DE/EN/ES',
        body: [
          'Todas las cadenas codificadas en las páginas de listado y detalle de Sesiones',
          'ahora se extraen del namespace i18n `sessions.*`, con traducciones completas',
          'al alemán, inglés y español.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-09',
    title: 'Editor handoff fix — router state replaces URL hash',
    category: 'bugfix',
    body: [
      'HashRouter was clobbering the code fragment when navigating from',
      'Sessions to the Editor. Switched to passing code via React Router',
      'state object, which survives the route transition cleanly.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'Editor-Übergabe-Fix — Router-Status ersetzt URL-Hash',
        body: [
          'HashRouter hat das Code-Fragment beim Navigieren von Sessions zum Editor',
          'überschrieben. Umgestellt auf Code-Übergabe via React-Router-Status-Objekt,',
          'das den Routenwechsel sauber übersteht.',
        ].join('\n'),
      },
      es: {
        title: 'Corrección de transferencia al editor — estado del router reemplaza hash URL',
        body: [
          'HashRouter sobreescribía el fragmento de código al navegar de Sesiones al Editor.',
          'Se cambió a pasar el código vía objeto de estado de React Router,',
          'que sobrevive limpiamente la transición de ruta.',
        ].join('\n'),
      },
    },
  },

  /* ── v1.0.1 release ──────────────────────────────────── */

  {
    version: '1.0.1',
    date: '2026-04-09',
    title: 'v1.0.1 — Electron 41, security hardening',
    category: 'release',
    body: [
      'Upgraded Electron 33 to 41 (fixes 17 CVEs). Fixed 11 production',
      'bugs: router, CSP, entitlements, updater, and design token issues.',
      'Added Apple code signing and notarization configuration.',
      'Fixed Vite path traversal vulnerabilities via npm audit fix.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'v1.0.1 — Electron 41, Sicherheitshärtung',
        body: [
          'Electron 33 auf 41 aktualisiert (behebt 17 CVEs). 11 Produktionsfehler behoben:',
          'Router, CSP, Berechtigungen, Updater und Design-Token-Probleme.',
          'Apple-Code-Signierung und Notarisierungskonfiguration hinzugefügt.',
          'Vite-Pfad-Traversal-Schwachstellen via npm audit fix behoben.',
        ].join('\n'),
      },
      es: {
        title: 'v1.0.1 — Electron 41, refuerzo de seguridad',
        body: [
          'Actualización de Electron 33 a 41 (corrige 17 CVEs). 11 errores de producción',
          'corregidos: router, CSP, permisos, actualizador y problemas de tokens de diseño.',
          'Configuración de firma de código y notarización de Apple añadida.',
          'Vulnerabilidades de path traversal de Vite corregidas vía npm audit fix.',
        ].join('\n'),
      },
    },
  },
  {
    date: '2026-04-09',
    title: 'Electron 33 to 41 upgrade — 17 CVEs fixed',
    category: 'bugfix',
    body: [
      'Security upgrade from Electron 33 to 41, resolving 17 known',
      'CVEs. Personal identity scrubbed from code signing config.',
    ].join('\n'),
    i18n: {
      de: {
        title: 'Electron-Upgrade von 33 auf 41 — 17 CVEs behoben',
        body: [
          'Sicherheits-Upgrade von Electron 33 auf 41, das 17 bekannte CVEs behebt.',
          'Persönliche Identität aus der Code-Signing-Konfiguration entfernt.',
        ].join('\n'),
      },
      es: {
        title: 'Actualización Electron 33 a 41 — 17 CVEs corregidos',
        body: [
          'Actualización de seguridad de Electron 33 a 41, resolviendo 17 CVEs conocidos.',
          'Identidad personal eliminada de la configuración de firma de código.',
        ].join('\n'),
      },
    },
  },

  /* ── v1.0.0 initial release ──────────────────────────── */

  {
    version: '1.0.0',
    date: '2026-04-09',
    title: 'v1.0.0 — Initial public release',
    category: 'release',
    body: [
      'First public release of Live Music Coder: a browser-based and',
      'desktop live coding music IDE.',
      '',
      'Core features shipped in v1.0.0:',
      '- 4 audio engines: Strudel, Tone.js, Web Audio API, MIDI',
      '- CodeMirror 6 editor with multi-tab support and live evaluation',
      '- Visual node graph (React Flow) for block-based composition',
      '- 3 real-time Canvas 2D visualizers (waveform, spectrum, timeline)',
      '- Audio recording with WebM export',
      '- Code sharing via URL compression and GitHub Gist integration',
      '- i18n support for German, English, and Spanish',
      '- Electron desktop app for macOS (arm64 + x64) with auto-update',
      '- Zustand state management with undo/redo history',
      '- Design tokens and dark mode base via CSS custom properties',
    ].join('\n'),
    i18n: {
      de: {
        title: 'v1.0.0 — Erste öffentliche Veröffentlichung',
        body: [
          'Erste öffentliche Veröffentlichung von Live Music Coder: eine browser-',
          'und desktop-basierte Live-Coding-Musik-IDE.',
          '',
          'Kernfunktionen in v1.0.0:',
          '- 4 Audio-Engines: Strudel, Tone.js, Web Audio API, MIDI',
          '- CodeMirror-6-Editor mit Multi-Tab-Unterstützung und Live-Auswertung',
          '- Visueller Knotengraph (React Flow) für blockbasierte Komposition',
          '- 3 Echtzeit-Canvas-2D-Visualizer (Waveform, Spectrum, Timeline)',
          '- Audioaufnahme mit WebM-Export',
          '- Code-Sharing via URL-Komprimierung und GitHub-Gist-Integration',
          '- i18n-Unterstützung für Deutsch, Englisch und Spanisch',
          '- Electron-Desktop-App für macOS (arm64 + x64) mit automatischer Aktualisierung',
          '- Zustand-Statusverwaltung mit Rückgängig/Wiederholen-Verlauf',
          '- Design-Tokens und Dunkelmodus-Basis via CSS-benutzerdefinierte Eigenschaften',
        ].join('\n'),
      },
      es: {
        title: 'v1.0.0 — Primera versión pública',
        body: [
          'Primera versión pública de Live Music Coder: un IDE de música live coding',
          'basado en navegador y escritorio.',
          '',
          'Funciones principales en v1.0.0:',
          '- 4 motores de audio: Strudel, Tone.js, Web Audio API, MIDI',
          '- Editor CodeMirror 6 con soporte multipestaña y evaluación en vivo',
          '- Grafo de nodos visual (React Flow) para composición basada en bloques',
          '- 3 visualizadores Canvas 2D en tiempo real (waveform, spectrum, timeline)',
          '- Grabación de audio con exportación WebM',
          '- Compartir código vía compresión de URL e integración con GitHub Gist',
          '- Soporte i18n para alemán, inglés y español',
          '- App de escritorio Electron para macOS (arm64 + x64) con actualización automática',
          '- Gestión de estado Zustand con historial de deshacer/rehacer',
          '- Tokens de diseño y base de modo oscuro via propiedades personalizadas CSS',
        ].join('\n'),
      },
    },
  },
]

/* ══════════════════════════════════════════════════════════
   Helpers
   ══════════════════════════════════════════════════════════ */

/**
 * Look up all changelog entries that belong to a given semver version.
 * Returns an empty array if no entries match.
 */
export function getChangelogByVersion(version: string): ChangelogEntry[] {
  return CHANGELOG.filter((entry) => entry.version === version)
}

/**
 * Return the locale-aware title and body for a changelog entry.
 * Falls back to English if the locale has no translation.
 */
export function getEntryLocale(
  entry: ChangelogEntry,
  locale: string,
): { title: string; body: string } {
  const lang = locale.split('-')[0] as 'de' | 'es'
  const override = entry.i18n?.[lang]
  return override ?? { title: entry.title, body: entry.body }
}
