/** What the server calls an account that signed in with Google or Apple without giving a name. */
const UNNAMED = 'Member'

/**
 * The name to greet someone by, or null when they never gave one: email
 * sign-up asks for no name, and "Member" is the server's stand-in, not a person.
 */
export function firstNameOf(name: string | null | undefined): string | null {
  const first = name?.trim().split(/\s+/)[0]
  return first && first !== UNNAMED ? first : null
}

/** The line under the app's name on the dashboard. */
export function greeting(firstName: string | null, isNew: boolean): string {
  return `${isNew ? 'Welcome' : 'Welcome back'}${firstName ? `, ${firstName}` : ''}`
}
