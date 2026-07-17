---
name: desktop-app-development
description: Guides building desktop applications for Windows, macOS, and Linux using Electron, Tauri, WPF, WinUI 3, Avalonia, JavaFX, and Uno Platform. Covers window management, system tray, auto-update, file system access, native menus, and installer packaging. Use when creating desktop software, admin tools, or cross-platform desktop clients.
---

# Desktop App Development

## When to Apply

Use for installable desktop software: productivity tools, admin panels, media apps, IDEs, utilities, and offline-first business applications.

## Stack Selection

| Need | Default | Platform |
|------|---------|----------|
| Cross-platform (web tech) | Tauri 2 | Win/Mac/Linux |
| Cross-platform (mature ecosystem) | Electron | Win/Mac/Linux |
| Windows-native modern | WinUI 3 + .NET | Windows |
| Windows legacy enterprise | WPF | Windows |
| Cross-platform .NET | Avalonia UI | Win/Mac/Linux |
| Cross-platform Java | JavaFX | Win/Mac/Linux |
| Apple-native | SwiftUI (macOS) | macOS |

Detect from `package.json` (electron/tauri), `*.csproj`, `build.gradle`, or `Package.swift`.

## Project Structure (Tauri/Electron)

```
src/                  # Frontend (React/Vue/Svelte)
src-tauri/ or electron/
├── main.rs / main.ts # Native shell, IPC
├── commands/         # Rust/Node backend handlers
└── tauri.conf.json
```

## Core Workflow

### 1. Requirements
- Target OS(es), offline needs, file system access
- System integration: tray icon, notifications, auto-start
- Update strategy: auto-update vs manual download

### 2. Foundation
- Window: min size, resizable, title bar style (native vs custom)
- IPC bridge between UI and native layer
- Config persistence (JSON in app data dir)

### 3. Native Features
- File dialogs, drag-and-drop
- System tray with context menu
- Global shortcuts (register carefully)
- Native menus (File, Edit, View, Help)

### 4. Quality Gates
- [ ] Works on target OS versions (e.g., Win 10+, macOS 12+)
- [ ] Graceful close (save state, confirm unsaved changes)
- [ ] Installer/uninstaller tested
- [ ] Auto-update works (if enabled)
- [ ] No console errors in production build
- [ ] Accessible: keyboard nav, focus management

## Electron vs Tauri

| | Electron | Tauri |
|---|----------|-------|
| Bundle size | ~150MB+ | ~5-15MB |
| Memory | Higher (Chromium) | Lower (system WebView) |
| Backend | Node.js | Rust |
| Maturity | Very high | Growing fast |
| Best for | Complex Node integrations | Lightweight apps |

Prefer **Tauri** for new projects unless heavy Node.js native modules are required.

## IPC Pattern (Tauri)

```typescript
// Frontend
import { invoke } from '@tauri-apps/api/core';
const data = await invoke<string>('read_config');

// Rust backend
#[tauri::command]
fn read_config() -> String { /* ... */ }
```

Never expose dangerous commands without validation.

## Window Management

- Single-instance: prevent duplicate windows on re-launch
- Remember window position/size across sessions
- Handle display changes (multi-monitor)
- macOS: traffic light buttons; Windows: custom title bar option

## File System

- Use app data directory for user files (not install dir)
- `app.getPath('userData')` (Electron) or `app_data_dir()` (Tauri)
- Handle permission errors gracefully
- Watch files for external changes when needed

## Auto-Update

| Stack | Tool |
|-------|------|
| Electron | electron-updater + GitHub Releases |
| Tauri | built-in updater plugin |
| .NET | Squirrel, MSIX |

Sign binaries for Windows (code signing cert) and macOS (Apple Developer).

## Packaging & Distribution

| Platform | Format |
|----------|--------|
| Windows | MSI, NSIS, MSIX |
| macOS | DMG, .app (notarized) |
| Linux | AppImage, .deb, Flatpak |

## Security

- Disable `nodeIntegration` in Electron renderer; use preload + contextBridge
- Validate all IPC inputs
- CSP for web content
- Don't run arbitrary user code without sandboxing

## Pair With

- **ui-ux-pro-max**: WPF, WinUI, Avalonia, JavaFX stack guidelines
- **database-development**: local SQLite or remote API data layer
- **web-app-development**: if using web frontend inside shell
