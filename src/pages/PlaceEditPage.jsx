import { useLocation, useNavigate, useParams } from 'react-router-dom'
import PlaceEditForm from './PlaceEditForm'
import PageHeader from '../components/ui/PageHeader'

export default function PlaceEditPage() {
  const { id } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const listUrl = `/lugares${state?.listSearch ?? ''}`

  return (
    <PlaceEditForm
      id={id}
      renderHeader={(place, actions) => (
        <PageHeader title={place.name} back={{ to: listUrl, label: 'Lugares' }} actions={actions} />
      )}
      onDeleted={() => navigate(listUrl, { replace: true })}
    />
  )
}
