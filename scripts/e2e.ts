// Runs the Playwright suite against a fresh static build on a free port, or
// against PLAYWRIGHT_BASE_URL when set, then checks the results file so a run
// that lost or skipped tests fails. Extra arguments go to `playwright test`;
// a filtered run (any extra argument) skips the minimum-count check.
import { createServer } from 'node:net'

function freePort() {
  return new Promise<number>((resolve, reject) => {
    const server = createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close(() => {
        if (address && typeof address === 'object') resolve(address.port)
        else reject(new Error('Could not allocate a port'))
      })
    })
  })
}

const port = process.env.E2E_PORT ?? String(await freePort())
if (!process.env.PLAYWRIGHT_BASE_URL) console.log(`E2E server port: ${port}`)

const args = process.argv.slice(2)
const runName = process.env.E2E_RUN_NAME ? `-${process.env.E2E_RUN_NAME}` : ''

const child = Bun.spawn(
  ['bunx', '--no-install', 'playwright', 'test', ...args],
  {
    stdio: ['inherit', 'inherit', 'inherit'],
    env: { ...process.env, E2E_PORT: port, ASTRO_TELEMETRY_DISABLED: '1' }
  }
)

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => child.kill(signal))
}

const playwrightExit = await child.exited
if (args.length) {
  console.log('Filtered run: skipping the test results check')
  process.exit(playwrightExit)
}

const verify = Bun.spawnSync(
  [
    'bun',
    'scripts/verify-results.ts',
    'playwright',
    `test-results${runName}/results.json`
  ],
  { stdio: ['inherit', 'inherit', 'inherit'] }
)
process.exit(playwrightExit || verify.exitCode)
