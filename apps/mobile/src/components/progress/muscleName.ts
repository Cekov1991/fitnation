/** A muscle group as the server names it ("upper_back"), as words. */
export function muscleName(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, ' ')
}
