import { Sheet } from '../components/ui'
import { Placeholder } from '../components/Screen'

export default function ComingSoon({ title, part, items }: { title: string; part: number; items: string[] }) {
  return <Sheet title={title}><Placeholder step={`4, part ${part}`} items={items} /></Sheet>
}
