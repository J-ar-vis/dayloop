export const DEVELOPER_EMAIL = 'thakurkumarraju2000@gmail.com'

export function isDeveloperEmail(email: string | undefined | null): boolean {
  return (email ?? '').trim().toLowerCase() === DEVELOPER_EMAIL
}
