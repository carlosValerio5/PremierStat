import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useParentSize } from '@visx/responsive'
import { scaleLinear } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { Group } from '@visx/group'
import type { Player } from '@/api/types'
import { rampVar } from '@/lib/ramp'
import { fmtSigned, surname } from '@/lib/format'
import { xgDelta } from '@/lib/players'
import { paths } from '@/lib/routes'

const MARGIN = { top: 16, right: 16, bottom: 56, left: 44 }
const tickLabel = {
  fill: 'var(--ink-2)',
  fontSize: 12,
  fontFamily: 'var(--font-sans)',
  fontStretch: '87.5%',
} as const

interface Props {
  players: Player[]
  /** Names to label permanently (the outliers the story is about) */
  highlight: string[]
}

/** Goals against expected goals for every regular scorer; the diagonal is "scored exactly as expected". */
export default function XgScatter(props: Props) {
  // Measure width only; the plot sets its own height from it.
  const { parentRef, width } = useParentSize({ debounceTime: 80, ignoreDimensions: 'height' })
  return (
    <div ref={parentRef} className="w-full">
      {width > 0 ? <Plot {...props} width={width} /> : null}
    </div>
  )
}

function Plot({ players, highlight, width }: Props & { width: number }) {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState<Player | null>(null)
  const height = Math.round(Math.min(560, Math.max(320, width * 0.62)))
  const innerW = width - MARGIN.left - MARGIN.right
  const innerH = height - MARGIN.top - MARGIN.bottom

  const max = useMemo(() => Math.ceil(Math.max(5, ...players.flatMap((p) => [p.gls, p.xg])) / 5) * 5, [players])
  const x = useMemo(() => scaleLinear<number>({ domain: [0, max], range: [0, innerW] }), [max, innerW])
  const y = useMemo(() => scaleLinear<number>({ domain: [0, max], range: [innerH, 0] }), [max, innerH])
  const labelled = new Set(highlight)

  return (
    <div className="relative">
      <svg width={width} height={height} role="img" aria-label="Scatter plot of goals against expected goals">
        <Group left={MARGIN.left} top={MARGIN.top}>
          {/* grid */}
          {x.ticks(6).map((t) => (
            <line key={`gx${t}`} x1={x(t)} x2={x(t)} y1={0} y2={innerH} stroke="var(--hair)" />
          ))}
          {y.ticks(6).map((t) => (
            <line key={`gy${t}`} x1={0} x2={innerW} y1={y(t)} y2={y(t)} stroke="var(--hair)" />
          ))}
          {/* "as expected" diagonal */}
          <line x1={x(0)} y1={y(0)} x2={x(max)} y2={y(max)} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />
          <text x={x(max * 0.82)} y={y(max * 0.82) - 8} textAnchor="end" className="agate" fontSize={12} fill="var(--ink-2)" transform={`rotate(${-Math.atan2(innerH, innerW) * (180 / Math.PI)} ${x(max * 0.82)} ${y(max * 0.82) - 8})`}>
            scored exactly as expected
          </text>

          {players.map((player) => {
            const delta = xgDelta(player)
            const isLabelled = labelled.has(player.name)
            return (
              <circle
                key={player.name}
                cx={x(player.xg)}
                cy={y(player.gls)}
                r={isLabelled ? 6 : 4.5}
                fill={rampVar(delta, 2)}
                stroke="var(--ink)"
                strokeWidth={isLabelled || hovered === player ? 1.5 : 0.6}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(player)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => navigate(paths.player(player.name), { viewTransition: true })}
              />
            )
          })}

          {players
            .filter((p) => labelled.has(p.name))
            .map((player) => {
              const above = xgDelta(player) >= 0
              return (
                <text
                  key={`l-${player.name}`}
                  x={x(player.xg)}
                  y={y(player.gls) + (above ? -11 : 19)}
                  textAnchor="middle"
                  fontSize={12.5}
                  fontWeight={700}
                  fill="var(--ink)"
                  stroke="var(--paper)"
                  strokeWidth={3}
                  paintOrder="stroke"
                  className="pointer-events-none agate"
                >
                  {surname(player.name)}
                </text>
              )
            })}

          <AxisBottom
            top={innerH}
            scale={x}
            numTicks={6}
            stroke="var(--rule)"
            tickStroke="var(--rule)"
            tickLabelProps={{ ...tickLabel, textAnchor: 'middle' }}
            label="Expected goals (xG)"
            labelProps={{ ...tickLabel, fill: 'var(--ink)', textAnchor: 'middle', fontWeight: 600 }}
            labelOffset={14}
          />
          <AxisLeft
            scale={y}
            numTicks={6}
            stroke="var(--rule)"
            tickStroke="var(--rule)"
            tickLabelProps={{ ...tickLabel, textAnchor: 'end', dx: -4, dy: 4 }}
            label="Goals"
            labelProps={{ ...tickLabel, fill: 'var(--ink)', textAnchor: 'middle', fontWeight: 600 }}
            labelOffset={22}
          />
        </Group>
      </svg>

      {hovered && (
        <div
          className="agate pointer-events-none absolute z-10 border-2 border-rule bg-paper px-3 py-2 text-sm shadow-[0_8px_20px_-10px_rgb(0_0_0/0.5)]"
          style={{
            left: Math.min(MARGIN.left + x(hovered.xg) + 12, width - 190),
            top: Math.max(0, MARGIN.top + y(hovered.gls) - 64),
          }}
        >
          <p className="font-bold">{hovered.name}</p>
          <p>
            {hovered.gls} goals · {hovered.xg.toFixed(1)} xG ·{' '}
            <span className="font-bold">{fmtSigned(xgDelta(hovered))}</span>
          </p>
        </div>
      )}
    </div>
  )
}
