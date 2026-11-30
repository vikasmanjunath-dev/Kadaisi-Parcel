import { useState } from 'react'
import { Package } from 'lucide-react'
import { Avatar, Button, Chip, Empty, Group, Page, RequestButton, Roll, Row, Segmented, Select, Skeleton, Switch, Tag, TextField } from '../components/ui'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'

function Showcase() {
  const [on, setOn] = useState(true)
  const [seg, setSeg] = useState('a')
  const [chip, setChip] = useState(true)
  const [sent, setSent] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [count, setCount] = useState(3)
  const toast = useToast()
  return (
    <div className="space-y-4">
      <div><p className="text-large">Large Title</p><p className="text-title1">Title 1</p><p className="text-title2">Title 2</p><p className="text-title3">Title 3</p><p className="text-headline">Headline</p><p>Body</p><p className="text-footnote text-label-2">Footnote</p></div>
      <div className="flex flex-wrap gap-2"><Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="destructive">Destructive</Button><Button disabled>Disabled</Button><Button small>Small</Button></div>
      <RequestButton requested={sent} onClick={() => setSent(true)} />
      <TextField label="Text field" placeholder="Placeholder" />
      <TextField label="With error" error="This field is required." />
      <Select label="Select"><option>Option</option></Select>
      <div className="flex flex-wrap items-center gap-4"><Switch label="Demo switch" checked={on} onChange={setOn} /><Avatar name="Arun Raj" /><Avatar name="Priya Devi" size={64} /><Tag>Tag</Tag><Button small variant="secondary" onClick={() => setCount(count + 1)}>Count <Roll value={count} /></Button></div>
      <Segmented label="Demo segments" value={seg} onChange={setSeg} options={[{ value: 'a', label: 'One' }, { value: 'b', label: 'Two' }]} />
      <div className="flex gap-2"><Chip selected={chip} onClick={() => setChip(!chip)}>Selected</Chip><Chip>Chip</Chip></div>
      <Group title="Grouped list"><Row leading={<Avatar name="Mani Kumar" />} title="Mani Kumar" subtitle="Bike · Adyar" chevron onClick={() => toast('Row tapped')} /><Row title="Simple row" chevron /></Group>
      <Skeleton />
      <Empty icon={Package} title="Empty state" text="A short explanation." action={<Button onClick={() => setSheet(true)}>Open sheet</Button>} />
      <Button variant="secondary" onClick={() => toast('This is a toast')}>Show toast</Button>
      <Sheet open={sheet} onClose={() => setSheet(false)} label="Demo sheet"><h2 className="text-title2">Bottom sheet</h2><p>Drag the grabber, or press Escape.</p></Sheet>
    </div>
  )
}

export default function Design() {
  return (
    <Page title="Design system">
      {(['light', 'dark'] as const).map((t) => (
        <section key={t} aria-label={`${t} theme`} className={`force-${t} rounded-card bg-bg p-4`}>
          <h2 className="mb-3 text-title3 capitalize">{t}</h2>
          <Showcase />
        </section>
      ))}
    </Page>
  )
}
