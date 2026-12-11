import { describe, expect, test } from 'bun:test'
import { buildSupportMailto, SUPPORT_EMAIL } from './support-email'

function parse(mailto: string) {
  const url = new URL(mailto)
  return {
    protocol: url.protocol,
    to: url.pathname,
    subject: url.searchParams.get('subject'),
    body: url.searchParams.get('body'),
    params: [...url.searchParams.keys()]
  }
}

describe('buildSupportMailto', () => {
  test('addresses support with the colour profile subject', () => {
    const mail = parse(buildSupportMailto('Ada', 'Analytical Engines'))

    expect(mail.protocol).toBe('mailto:')
    expect(mail.to).toBe(SUPPORT_EMAIL)
    expect(mail.subject).toBe('mpro5 Saturn colour profile')
    expect(mail.body).toContain(
      'My name is Ada and I am from Analytical Engines.'
    )
  })

  test('keeps names with URL-significant characters inside the body', () => {
    const mail = parse(buildSupportMailto('Zoë & Co #1', 'R&D? 100%'))

    // Unencoded, "&" or "#" would start a new parameter or a fragment
    expect(mail.params).toEqual(['subject', 'body'])
    expect(mail.body).toContain(
      'My name is Zoë & Co #1 and I am from R&D? 100%.'
    )
  })

  test('keeps the line breaks of the message', () => {
    const mail = parse(buildSupportMailto('Ada', 'Analytical Engines'))

    expect(mail.body?.split('\n')).toEqual([
      'To whom it may concern',
      '',
      expect.stringContaining('My name is Ada'),
      '',
      'I look forward to hearing from you'
    ])
  })
})
