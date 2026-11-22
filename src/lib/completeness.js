// El `key` viaja en la URL de Lugares (?falta=foto)
export const REQUIREMENTS = [
  { key: 'foto', label: 'Fotos', missing: 'Sin fotos', test: p => p.photos?.length > 0 },
  { key: 'direccion', label: 'Dirección', missing: 'Sin dirección', test: p => Boolean(p.address) },
  { key: 'telefono', label: 'Teléfono', missing: 'Sin teléfono', test: p => Boolean(p.phone) },
  { key: 'web', label: 'Sitio web', missing: 'Sin sitio web', test: p => Boolean(p.website) },
]
