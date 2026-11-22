import { useEffect, useRef, useState } from 'react'
import { formatNumber } from '../../lib/format'

const HEIGHT = 250
const MARGIN = { top: 28, right: 28, bottom: 32, left: 52 }

// 1, 2 o 5 × 10ⁿ, siempre entero porque se grafican cantidades
function niceStep(max) {
  const raw = Math.max(1, max / 4)
  const power = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].map(m => m * power).find(step => step >= raw)
}

/** `data`: [{ label, value }] */
export default function LineChart({ data, label }) {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)

  // Se mide el ancho: escalar el viewBox deforma el texto
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  const max = Math.max(...data.map(d => d.value), 1)
  const step = niceStep(max)
  const top = Math.ceil(max / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)

  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right)
  const baseline = HEIGHT - MARGIN.bottom
  const x = i => MARGIN.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const y = value => baseline - (value / top) * (baseline - MARGIN.top)
  const line = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ')
  // Con muchos puntos se rotula uno de cada tantos
  const every = Math.ceil(data.length / Math.max(1, Math.floor(innerW / 64)))

  return (
    <div ref={ref} className="chart" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" aria-label={`${label}: ${data.map(d => `${d.label}, ${d.value}`).join('; ')}`}>
          {ticks.map(tick => (
            <g key={tick}>
              <line className="chart-grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} />
              <text className="chart-axis" x={MARGIN.left - 10} y={y(tick)} dy="0.32em" textAnchor="end">{formatNumber(tick)}</text>
            </g>
          ))}
          {data.length > 1 && (
            <>
              <polygon className="chart-area" points={`${x(0)},${baseline} ${line} ${x(data.length - 1)},${baseline}`} />
              <polyline className="chart-line" points={line} />
            </>
          )}
          {data.map((d, i) => (
            <g key={i}>
              <circle className="chart-point" cx={x(i)} cy={y(d.value)} r={4.5}>
                <title>{`${d.label}: ${formatNumber(d.value)}`}</title>
              </circle>
              {i % every === 0 && (
                <>
                  <text className="chart-value" x={x(i)} y={y(d.value) - 11} textAnchor="middle">{formatNumber(d.value)}</text>
                  <text className="chart-axis" x={x(i)} y={HEIGHT - 10} textAnchor="middle">{d.label}</text>
                </>
              )}
            </g>
          ))}
        </svg>
      )}
    </div>
  )
}
