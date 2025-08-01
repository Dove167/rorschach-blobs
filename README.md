# HorizonTS

A tiny TypeScript project demonstrating running TS directly with the `tsx` runtime — no precompile step needed.

## Running TypeScript with tsx (no build step)

This project uses [`tsx`](https://github.com/esbuild-kit/tsx), a runtime that transpiles TypeScript in-memory and executes it immediately. That means you can run `.ts` files directly without generating `.js` output.

Command examples:
- From package.json script:
  - `npm run start`
- Direct:
  - `npx tsx main.ts 10 5 2 3`
  - or if installed locally: `./node_modules/.bin/tsx main.ts 10 5 2 3`

What happens:
1. `tsx` hooks into Node as a loader.
2. It transpiles `main.ts` and any imported `.ts` files (e.g., `mathHelpers.ts`) on the fly (via esbuild/swc).
3. Node executes the transpiled code immediately. No `dist/`, no `tsc -w`, no emitted JS files.

Key evidence in this repo:
- [`package.json`](package.json:1) includes:
  - `"start": "tsx main.ts 10 5 2 3"`
  - devDependencies: `"tsx"`, `"typescript"`
- [`tsconfig.json`](tsconfig.json:1) is standard; no explicit build output is configured. `tsx` respects TS settings for type checking but does not emit files.
- [`main.ts`](main.ts:1) imports local TS (`./mathHelpers`) and Node core modules (`fs`, `path`) and reads CLI args.
- [`mathHelpers.ts`](mathHelpers.ts:1) is a normal TS module that `tsx` transpiles and loads automatically.

## How it works (conceptual)

- Traditional: `tsc` compiles `.ts` -> `.js` (often into `dist/`), then Node runs the `.js`.
- With `tsx`: Node runs `.ts` directly using `tsx`’s loader, which transpiles on demand in memory. Faster feedback, fewer moving parts for small/CLI projects.

## Compare: tsx runtime vs tsc build

- Build artifacts:
  - `tsc`: Emits `.js` and sourcemaps, useful for publishing or deployment.
  - `tsx`: No emission; great for development scripts, CLIs, quick tasks.
- Speed:
  - `tsx`: Fast startup via esbuild/swc.
  - `tsc`: Can be slower; better for strict builds and libraries needing type declarations.
- Declarations (`.d.ts`):
  - `tsx`: Does not emit types.
  - `tsc`: Can emit `.d.ts` for library consumers.
- Production:
  - Small tools/services can run with `tsx` directly (especially in Node 18+). For larger apps or to minimize cold starts/footprint, a build step is still common.

## How to run

- `npm run start`
- or `npx tsx main.ts 10 5 2 3`

This example:
- Ensures a `dataPoints` folder exists
- Writes the provided numbers to `dataPoints/points.txt`
- Computes the Euclidean distance between two points `(x1,y1)` and `(x2,y2)`
- Appends a human-readable result line

## Debugging with tsx

- VS Code: Create a launch config that uses `tsx` as the runtime.
- Simple approach: `node --loader tsx ./main.ts 10 5 2 3` (for ESM) or just `npx tsx main.ts ...`.
- Sourcemaps: `tsx` supports sourcemaps for step-through debugging in editors.

## Testing ideas

You can run test files directly with `tsx`:
- Example: `npx tsx tests/my-test.ts`
For a full test framework, add Jest/Vitest and configure to run TS via `tsx` or their own TS integrations.

## Common pitfalls and tips

- Type checking vs runtime:
  - `tsx` transpiles quickly; type errors may not block execution unless you enable type-checking separately (e.g., `tsc --noEmit` in CI).
- Declarations:
  - If you’re building a library for others, still use `tsc` to emit `.d.ts`.
- Module type:
  - This repo uses `"module": "commonjs"` in `tsconfig.json`. `tsx` supports both CJS and ESM; choose what matches your Node setup.
- Node APIs:
  - Works fine with core modules (fs, path, etc.) as demonstrated.

## When to choose tsx

- You want quick dev loops and zero build config.
- You’re writing small scripts, CLIs, or services where emitting JS isn’t necessary.
- You want to avoid `dist/` clutter and keep the project simple.

## When to keep a tsc build

- You need `.d.ts` for consumers.
- You’re publishing to NPM with a stable JS output.
- You want build-time optimizations, bundling, or specific compiler outputs.

---
Summary: `tsx` lets you run TS directly. This repo’s `"start": "tsx main.ts 10 5 2 3"` and presence of `tsx` in devDependencies are why you can execute the TypeScript entry without precompiling to JavaScript.