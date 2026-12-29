import { Big, Key } from '../ui/Big'

/** One big sentence. Its *key words*, between stars, are in the brand colour and stay on one line. */
export function Say({ children }: { children: string }) {
  return <Big>{children.split('*').map((part, i) => (i % 2 ? <Key key={i}>{part}</Key> : part))}</Big>
}
