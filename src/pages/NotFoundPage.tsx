import { Link } from 'react-router'
import { Card, PageHeader } from '../components/ui'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Nicht gefunden" />
      <Card>
        <p className="text-ink-muted">Diese Seite gibt es nicht.</p>
        <Link to="/woche" className="mt-4 inline-flex min-h-11 items-center font-bold underline">
          Zur Woche
        </Link>
      </Card>
    </>
  )
}
