export const SUPPORT_EMAIL = 'support@mpro.app'

export function buildSupportMailto(userName: string, orgName: string) {
  const subject = encodeURIComponent('mpro5 Saturn colour profile')
  const body = encodeURIComponent(`To whom it may concern

My name is ${userName} and I am from ${orgName}. I have generated a theme I would like to discuss with you for use in our mpro5 Saturn mobile app.

I look forward to hearing from you`)

  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
}
