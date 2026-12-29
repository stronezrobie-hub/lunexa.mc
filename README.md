# Lunexa

Lunexa is an open-source Minecraft: Java Edition launcher for Windows and Linux.

The project is being built from scratch. The desktop application is designed around local-first storage: launcher profiles, settings, and logs stay on the user's computer. An internet connection is required to download game versions and dependencies; installed instances are intended to remain usable offline.

## Project status

**Early development — not ready for playing Minecraft yet.**

This repository currently contains the initial desktop application foundation. Minecraft version installation, offline profile handling, mod-loader support, and game launching will be implemented and tested in later milestones.

## Planned stack

- Tauri 2 + Rust for the desktop runtime
- React + TypeScript + Vite for the interface
- SQLite for local launcher metadata
- GitHub Actions for checks and Windows/Linux release builds
- A separate Next.js website, deployed on Vercel

## Development

Requirements: Node.js LTS, pnpm, Rust (stable), and the platform prerequisites listed in the [Tauri documentation](https://v2.tauri.app/start/prerequisites/).

```bash
pnpm install
pnpm --filter @lunexa/launcher tauri:dev
```

## Platforms

- Windows 10/11 (x64)
- Linux (x64; distribution-specific packaging will be documented)

## Contributing

Issues and pull requests are welcome. Contribution guidelines and CI checks will be added as the project matures.

## License

A project license has not yet been selected. Until one is added, all rights are reserved by the copyright holder.
