import { useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useFeedback } from '../context/FeedbackContext'
import { deletePhoto, uploadPhoto } from '../api/places'
import { plural } from '../lib/format'
import Card from '../components/ui/Card'
import Icon from '../components/ui/Icon'

export default function PlacePhotos({ place, onChanged }) {
  const { token } = useAuth()
  const { toast, confirm } = useFeedback()
  const [photos, setPhotos] = useState(place.photos ?? [])
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  async function handleUpload(e) {
    const input = e.target
    const files = [...input.files]
    if (!files.length) return

    setUploading(true)
    let uploaded = 0
    for (const file of files) {
      try {
        const { url } = await uploadPhoto(token, place.id, file)
        setPhotos(list => [...list, url])
        uploaded++
      } catch (err) {
        toast(`${file.name}: ${err.message}`, 'error')
      }
    }
    setUploading(false)
    input.value = ''
    if (uploaded) {
      toast(plural(uploaded, 'foto subida', 'fotos subidas'))
      onChanged?.()
    }
  }

  async function handleDelete(url) {
    const ok = await confirm({
      title: 'Eliminar foto',
      message: 'La foto se borra del servidor. Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar foto',
    })
    if (!ok) return
    try {
      await deletePhoto(token, place.id, url)
      setPhotos(list => list.filter(u => u !== url))
      toast('Foto eliminada')
      onChanged?.()
    } catch (err) {
      toast(`No se pudo eliminar: ${err.message}`, 'error')
    }
  }

  return (
    <Card
      title={`Fotos (${photos.length})`}
      subtitle="La primera es la portada en la app. Se guardan al subirlas."
      action={
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => fileRef.current.click()} disabled={uploading}>
          <Icon name="plus" size={14} />
          {uploading ? 'Subiendo…' : 'Subir'}
        </button>
      }
    >
      <input ref={fileRef} type="file" multiple hidden accept="image/jpeg,image/png,image/webp" onChange={handleUpload} />

      {photos.length === 0 ? (
        <button type="button" className="photos-empty" onClick={() => fileRef.current.click()} disabled={uploading}>
          <Icon name="image" size={24} />
          Subí la primera foto (JPG, PNG o WebP)
        </button>
      ) : (
        <ul className="photos-grid">
          {photos.map((url, i) => (
            <li key={url} className={`photos-item${i === 0 ? ' photos-item--cover' : ''}`}>
              <img src={url} alt={`Foto ${i + 1} de ${place.name}`} loading="lazy" />
              {i === 0 && <span className="photos-cover">Portada</span>}
              <button type="button" className="photos-delete" onClick={() => handleDelete(url)} aria-label={`Eliminar foto ${i + 1}`}>
                <Icon name="trash" size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
