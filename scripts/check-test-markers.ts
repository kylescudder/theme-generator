// Rejects committed focused, skipped or placeholder tests, and test.fail()
// declarations without a "Known defect:" comment explaining them. The repo has
// no ESLint, so this stands in for a no-restricted-syntax rule.
import { Glob } from 'bun'

const BANNED = /\.(only|skip|todo|fixme|skipIf|todoIf)\b/
const EXPECTED_FAILURE = /\b(test|it)\.(fail|failing)\s*\(/
const problems: string[] = []

const files = [
  ...new Glob('tests/**/*.ts').scanSync('.'),
  ...new Glob('src/**/*.test.{ts,tsx}').scanSync('.')
]

for (const file of files) {
  const lines = (await Bun.file(file).text()).split('\n')
  lines.forEach((line, index) => {
    const code = line.replace(/\/\/.*$/, '')
    const where = `${file}:${index + 1}`
    if (BANNED.test(code)) problems.push(`${where} ${line.trim()}`)
    if (EXPECTED_FAILURE.test(code)) {
      const comment = lines.slice(Math.max(0, index - 4), index).join('\n')
      if (!/\/\/ Known defect:/.test(comment))
        problems.push(`${where} test.fail() needs a "// Known defect:" comment`)
    }
  })
}

if (problems.length) {
  console.error(
    `Focused, skipped or unexplained tests:\n- ${problems.join('\n- ')}`
  )
  process.exit(1)
}
console.log(`Test markers check passed (${files.length} files)`)
