// Fails a full test run that lost tests, skipped some, retried any or had
// failures, so a typo that empties a suite cannot pass with "0 tests".
//
//   bun scripts/verify-results.ts playwright test-results/results.json
//   bun scripts/verify-results.ts unit test-results/unit/junit.xml
//
export {}

// Raise these floors when tests are added; lower them only with a reason.
const MINIMUM_TESTS = {
  unit: 40,
  playwright: { 'desktop-chromium': 24, 'mobile-chromium': 2 } as Record<
    string,
    number
  >
}

// Tests declared with test.fail() for a known defect. Each passes only while
// the defect is still present; fixing one makes it fail until it is removed
// from this list and turned into an ordinary test.
const KNOWN_DEFECTS = [
  'keeps focus while a colour is typed key by key',
  'fills colours missing from a saved theme with defaults',
  'picks a primary colour with the keyboard'
]

const [kind, file] = process.argv.slice(2)
const problems: string[] = []

if (kind === 'unit') {
  const xml = await Bun.file(file).text()
  const totals =
    /<testsuites[^>]*\btests="(\d+)"[^>]*\bfailures="(\d+)"[^>]*\bskipped="(\d+)"/.exec(
      xml
    )
  if (!totals) throw new Error(`No JUnit totals in ${file}`)
  const [tests, failures, skipped] = totals.slice(1).map(Number)
  if (tests < MINIMUM_TESTS.unit)
    problems.push(
      `${tests} unit tests ran, expected at least ${MINIMUM_TESTS.unit}`
    )
  if (failures) problems.push(`${failures} unit tests failed`)
  if (skipped) problems.push(`${skipped} unit tests were skipped or todo`)
  console.log(`Unit: ${tests} tests, ${failures} failed, ${skipped} skipped`)
} else if (kind === 'playwright') {
  type Result = { status: string; retry: number }
  type Test = {
    projectName: string
    status: 'expected' | 'unexpected' | 'flaky' | 'skipped'
    annotations: { type: string }[]
    results: Result[]
  }
  type Spec = { title: string; tests: Test[] }
  type Suite = { specs?: Spec[]; suites?: Suite[] }
  const report = (await Bun.file(file).json()) as {
    stats: Record<string, number>
    errors: { message: string }[]
    suites: Suite[]
  }

  const tests: { title: string; test: Test }[] = []
  const collect = (suite: Suite) => {
    for (const spec of suite.specs ?? [])
      for (const test of spec.tests) tests.push({ title: spec.title, test })
    suite.suites?.forEach(collect)
  }
  report.suites.forEach(collect)

  const { expected, unexpected, flaky, skipped } = report.stats
  console.log(
    `Playwright: ${expected} expected, ${unexpected} unexpected, ${flaky} flaky, ${skipped} skipped`
  )
  for (const error of report.errors)
    problems.push(`run error: ${error.message.split('\n')[0]}`)
  if (unexpected) problems.push(`${unexpected} tests failed`)
  if (flaky) problems.push(`${flaky} tests only passed on retry`)
  if (skipped) problems.push(`${skipped} tests were skipped`)

  for (const [project, minimum] of Object.entries(MINIMUM_TESTS.playwright)) {
    const count = tests.filter((t) => t.test.projectName === project).length
    console.log(`  ${project}: ${count} tests (minimum ${minimum})`)
    if (count < minimum)
      problems.push(
        `${project} ran ${count} tests, expected at least ${minimum}`
      )
  }
  for (const { title, test } of tests) {
    if (test.results.some((r) => r.retry > 0))
      problems.push(`retried: ${title} [${test.projectName}]`)
  }

  const expectedFailures = tests.filter(({ test }) =>
    test.annotations.some((a) => a.type === 'fail')
  )
  for (const { title, test } of expectedFailures) {
    console.log(`  known defect still present: ${title} [${test.projectName}]`)
    if (!KNOWN_DEFECTS.includes(title))
      problems.push(`unlisted test.fail(): ${title}; add it to KNOWN_DEFECTS`)
  }
  for (const title of KNOWN_DEFECTS) {
    if (!expectedFailures.some((t) => t.title === title))
      problems.push(
        `known defect test missing or no longer test.fail(): ${title}`
      )
  }
} else {
  throw new Error('Usage: verify-results.ts <unit|playwright> <file>')
}

if (problems.length) {
  console.error(`\nTest results check failed:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log('Test results check passed')
