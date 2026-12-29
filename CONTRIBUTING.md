# Contributing to Lunexa

Thanks for considering a contribution.

## Before opening a pull request

1. Open or find an issue describing the change.
2. Keep pull requests focused and explain the user-visible impact.
3. Run the relevant checks locally.
4. Do not include credentials, access tokens, personal game data, or local launcher directories.

## Development

- Desktop app: `apps/launcher`
- Website: `apps/website`
- Rust/Tauri runtime: `apps/launcher/src-tauri`

Install dependencies with `pnpm install`. Run the desktop frontend with `pnpm dev`, or start the Tauri shell with `pnpm --filter @lunexa/launcher tauri:dev`.

All contributions are subject to maintainer review. A pull request is not merged automatically.
