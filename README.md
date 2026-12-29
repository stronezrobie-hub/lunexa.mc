# Lunexa

Open-source Minecraft: Java Edition launcher for Windows and Linux.

Lunexa is a local-first desktop application. Player profiles and launcher settings stay on the user's computer. Minecraft files are downloaded from Mojang's official metadata and file infrastructure through the launcher engine.

## First playable alpha

The current alpha supports **Vanilla Minecraft Java Edition 1.21.4** with a local offline profile.

1. Install a 64-bit Java 21 runtime and make sure `java -version` works in your terminal.
2. Download the Windows installer or Linux package from GitHub Releases (when the first release is published).
3. Open Lunexa, enter an offline nickname (3–16 letters, numbers, or underscores), and press **POBIERZ / GRAJ**.
4. On first launch, keep an internet connection active while Minecraft files are downloaded.

The first installation can take several minutes. Later launches reuse the local installation.

**Offline profile limitation:** this is not a Microsoft account and does not prove game ownership. It cannot join servers that require Microsoft/Minecraft account authentication. Use only in environments where offline-mode access is permitted.

## Project structure

- `apps/launcher` — Tauri 2 + React + TypeScript desktop launcher
- `apps/website` — Next.js website for downloads, documentation, and community
- `docs` — architecture and contributor documentation

## Development

Requirements: Node.js 20+, pnpm 10+, Rust stable, and the Tauri prerequisites for your OS.

```bash
corepack enable
pnpm install
pnpm --filter @lunexa/launcher tauri:dev
```

Build the desktop app:

```bash
pnpm --filter @lunexa/launcher tauri:build
```

## Current alpha scope

- Vanilla 1.21.4 install and launch
- Local/offline nickname profile
- Java detection and optional Java executable path
- Local game data under the operating system's Lunexa application data directory
- Windows and Linux packaging pipeline

Fabric, Forge, NeoForge, Microsoft authentication, Java runtime auto-provisioning, mod management, and additional version support are not yet included.

## License

License decision pending.
