# mpro5 Theme Generator

Customize primary and secondary colors, preview the mpro5 interface, and download
the resulting theme as JSON. Theme settings persist in the browser's local storage;
the app does not require a database or application secrets.

## Development

This is an Astro site. The generator is a React island rendered in the browser,
because the theme is read from local storage. Use Bun 1.4.5, matching
`.bun-version` and the Docker build:

```sh
bun install --frozen-lockfile
bun run dev
```

| Script              | Purpose                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `bun run typecheck` | `astro check`                                                                                 |
| `bun run test`      | Unit tests (colour maths, support email), with the test-count and focused/skipped test checks |
| `bun run test:e2e`  | Builds the site and runs the Playwright journeys against it on a free port (**E2E tests**)    |
| `bun run build`     | Static output in `dist/`                                                                      |
| `bun run format`    | Prettier with the house style                                                                 |

### Tests

Before the first E2E run, install the browser once with
`bunx --no-install playwright install chromium`.

- **E2E journeys** live in `tests/`, one file per journey: editing, persistence,
  export, picker, preview and contact. Tests tagged `@mobile` run on a Pixel 7
  viewport; the rest on desktop Chrome. Every test fails on a page or console
  error.
- **Production image:** CI runs the same suite against the Caddy container.
  Locally, start the image and set `PLAYWRIGHT_BASE_URL` (and `E2E_RUN_NAME` to
  keep its reports apart).
- **Lost tests fail the run:** `scripts/verify-results.ts` fails any full run
  that has fewer tests than its floor, or any failed, skipped, flaky or retried
  test. Raise the floor when you add tests. A filtered run such as
  `bun run test:e2e tests/export.spec.ts` skips the floor.
- **Known defects** are `test.fail()` tests with a `// Known defect:` comment,
  listed in `KNOWN_DEFECTS`. Once the defect is fixed the test fails, so turn it
  into an ordinary test.
- `scripts/check-test-markers.ts` rejects committed `.only`, `.skip`, `.todo` and
  `.fixme`.

`bun run build` writes static files to `dist/`. The Docker image serves them from
an unprivileged Caddy container, which also answers `/healthz` with
`{"ok":true,"revision":"<sha>"}` and sends `X-Theme-Generator-Revision` on every
response.

## Host deployment

See [the deployment instructions](deploy/README.md) for building, routing,
CI checks, attested image releases, the host deploy service, rollback, and the
Netlify cutover. Pushes to this branch run CI; only `main` can publish or deploy.
Production activation still requires host and Cloudflare setup.
