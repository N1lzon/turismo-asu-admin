import { useState } from 'react'
import { getCategory } from '../../lib/categories'
import Icon from './Icon'

export default function Thumb({ place }) {
  const src = place.photos?.[0]
  const [failed, setFailed] = useState(null)

  if (src && failed !== src) {
    return <img className="ui-thumb" src={src} alt="" loading="lazy" onError={() => setFailed(src)} />
  }
  return (
    <span className={`ui-thumb ui-thumb--${place.category}`}>
      <Icon name={getCategory(place.category).icon} />
    </span>
  )
}
