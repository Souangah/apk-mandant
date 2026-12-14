This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint (first run creates an ESLint config — ask the owner first)
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run `npx expo-doctor` and check the modified files for errors before declaring any task done. There is no TypeScript in this project: do not run `tsc`.

## Language

- **JavaScript only** (`.js` / `.jsx`). Never add TypeScript files, `tsconfig.json` or type packages.
- Backend: PHP + MySQL via PDO, served at `https://sidney-espace.sidneyespace.com/api/`.

## Navigation & Routing

- Use **React Navigation 7** (already in place). Do not migrate to Expo Router.
- Stack navigator: `config/router.js`. Bottom tabs: `config/BottomTab.js`. Register every new screen in one of them.
- Screens live in `screens/<domain>/`, shared logic in `config/` and `service/`.
- Navigate by route name as a string: `navigation.navigate("Connexion")`.
- Docs: https://reactnavigation.org/docs/getting-started

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Working rules (set by the project owner)

- Analyse the affected files before any change.
- Never remove an existing feature without the owner's approval; preserve what already works.
- Prefer targeted edits; never rewrite a whole file unless necessary.
- For significant operations, propose a plan first and wait for approval.
- Never touch the production database without explicit approval.
- After each change, explain what was modified and list the files concerned.
- Aim for clean, secure, maintainable, professional code. Communicate with the owner in French.
