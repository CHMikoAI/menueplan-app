import { Card, PageHeader } from '../components/ui'

export function PlaceholderPage({ title, text }: { title: string; text: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <p className="text-ink-muted">{text}</p>
      </Card>
    </>
  )
}
