# Private Game

A small, modular browser game foundation using HTML, CSS, and native JavaScript modules. No runtime packages, framework, game engine, bundler, or installation step. Node is used only for local development, tests, and static packaging.

The current experiment is deliberately small: move a marker around one seeded map, collide with solid tiles, regenerate by seed, and resume your local position. The camera follows the marker at the center of the canvas. Combat, monsters, inventory, upgrades, audio, and progression are left for later experiments.

## Run

Use Node 22 or newer (CI uses Node 24). These commands work on Windows, macOS, and Linux:

```sh
npm run dev
```

Open `http://127.0.0.1:4173`. On PowerShell installations that restrict script execution, use `npm.cmd run dev`. No `npm install` is needed. Native modules must be served over HTTP; opening `index.html` through `file://` is not supported.

- **Move:** WASD, arrow keys, or hold the on-screen directional buttons. Multiple touches support diagonal movement.
- **Pause:** Escape or the Pause button. Switching tabs or leaving the window pauses automatically; resume explicitly.
- **Generate:** enter a seed. The same seed and generator version reproduce the same map. Generating resets position to spawn.
- **Persistence:** seed and position save every five active seconds, on pause, and when leaving the page. Browser storage failure leaves the current session playable.

For a phone on your local network:

```sh
npm run dev -- --host 0.0.0.0
```

Open `http://<your-computer-LAN-address>:4173` on that device. The normal dev command binds to loopback only. Touch controls use Pointer Events; layout uses the dynamic viewport and safe-area insets. The baseline is modern Chrome, Edge, Firefox, and Safari with ES modules, Canvas 2D, Pointer Events, and ResizeObserver. No native mobile or game-engine dependency is required.

## Project layout

| Location | Responsibility |
| --- | --- |
| `src/app.js` | Composition, lifecycle, DOM controls, orchestration |
| `src/config.js` | Small, explicit experiment parameters |
| `src/simulation/` | Browser-independent state and fixed-step movement |
| `src/presentation/` | Read-only canvas rendering, camera and coordinate conversion |
| `src/input/` | Keyboard and pointer adapters producing normalized movement intent |
| `src/persistence/` | Injected storage, versioned envelopes, session validation |
| `src/generation/` | Seeded PRNG, bounded generation, composable named constraints |
| `src/world/` | Shared map queries and collision geometry |
| `src/core/` | Fixed-step timing, independent of rendering and simulation |
| `styles/` | Responsive HTML interface |
| `tests/` | Node's built-in test runner; no testing packages |
| `scripts/` | Cross-platform local server, syntax checks, static build |

See [architecture and extension contracts](docs/architecture.md) for the data flow and where to add an experiment.

## Checks and static output

```sh
npm test
npm run check
npm run build
npm run preview
```

`check` parses JavaScript and runs the tests. Tests exercise deterministic generation, constraints and failure budgets, collision and simulation timing, camera transforms, input cleanup, storage failures, module boundaries, and serving the built site beneath a GitHub Pages-style subpath.

`build` copies only the browser entry point, `src/`, and `styles/` into `dist/`, plus `.nojekyll`. It performs no transpilation or minification. `dist/` is generated and ignored by Git. All asset/import URLs are relative, so the output works at both `/` and `/repository-name/`. Refresh the browser after editing source; the small dev server deliberately has no live-reload dependency.

## GitHub Pages

[The workflow](.github/workflows/pages.yml) checks every push and pull request on Linux, Windows, and macOS. A successful push to the repository's **default branch** then builds and deploys `dist/`. Manual dispatch deploys only when run on that default branch. Feature branches and PRs never deploy. There are no personal access tokens or repository secrets to configure.

Repository: [HexCypher/browserGame_Prototype](https://github.com/HexCypher/browserGame_Prototype). The default branch is `main`.

```sh
git clone https://github.com/HexCypher/browserGame_Prototype.git
cd browserGame_Prototype
npm run dev
```

GitHub Pages uses **GitHub Actions** as its publishing source. Every successful push to `main` runs the checks, builds the static site, and deploys it. You can also run **Check and deploy** manually from Actions on `main`. The `github-pages` environment reports the deployed URL.

For another repository, enable **Settings → Pages → Build and deployment → GitHub Actions** before deploying. Keep the environment's deployment branch rule restricted to the default branch. GitHub Pages eligibility depends on repository visibility and account plan; a private repository does not itself establish a private website.

The workflow follows GitHub's [custom Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), with publishing permissions scoped to the deploy job.
