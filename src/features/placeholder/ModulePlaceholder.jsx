import PageHeader from '../../components/ui/PageHeader'
import { EmptyState } from '../../components/ui/StateViews'

export default function ModulePlaceholder({ title, description }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="card">
        <EmptyState title="Coming soon" description={`The ${title} module has not been built yet.`} />
      </div>
    </>
  )
}
