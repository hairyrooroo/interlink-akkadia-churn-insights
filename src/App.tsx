import { useEffect, useMemo, useState } from 'react'
import data from './dashboard-data.json'

type Page = 'overview' | 'types' | 'player'
type TypeKey = 'A' | 'B' | 'C' | 'D' | 'S'
type ChartRow = Record<string, string | number>
type PackedPlayer = (typeof data.allPlayers)[number] & {
  r: number
  x: number
  y: number
}

const colors: Record<TypeKey, string> = {
  A: '#E85A6B',
  B: '#9B5DD6',
  C: '#E0912B',
  D: '#5F6B7A',
  S: '#1B9AD1',
}

const typeInfo = {
  ...Object.fromEntries(data.churnTypes.map((type) => [type.key, type])),
  S: { key: 'S', name: '정착', fix: '-', evidence: '' },
} as Record<
  TypeKey,
  { key: string; name: string; fix: string; evidence: string }
>

const format = (value: number | null) =>
  value == null ? '–' : value.toLocaleString()

function LineChart({
  rows,
  xKey,
  yKeys,
  strokeColors,
  max: fixedMax,
  unit = '',
  step = false,
  every = 7,
}: {
  rows: ChartRow[]
  xKey: string
  yKeys: string[]
  strokeColors: string[]
  max?: number
  unit?: string
  step?: boolean
  every?: number
}) {
  const width = 680
  const height = 240
  const left = 40
  const right = 16
  const top = 14
  const bottom = 30
  const max =
    fixedMax ??
    Math.max(...rows.flatMap((row) => yKeys.map((key) => Number(row[key])))) *
      1.1
  const x = (index: number) =>
    left + (index * (width - left - right)) / (rows.length - 1)
  const y = (value: number) =>
    top + (1 - value / max) * (height - top - bottom)

  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {[0, 0.5, 1].map((fraction) => (
        <g key={fraction}>
          <line
            x1={left}
            x2={width - right}
            y1={y(max * fraction)}
            y2={y(max * fraction)}
            stroke="#E3E8EE"
          />
          <text
            x={left - 6}
            y={y(max * fraction) + 4}
            textAnchor="end"
          >
            {Math.round(max * fraction)}
            {unit}
          </text>
        </g>
      ))}
      {rows.map(
        (row, index) =>
          index % every === 0 && (
            <text
              key={`${row[xKey]}-${index}`}
              x={x(index)}
              y={height - 8}
              textAnchor="middle"
            >
              {row[xKey]}
            </text>
          ),
      )}
      {yKeys.map((key, keyIndex) => {
        const path = rows
          .map((row, index) => {
            const pointY = y(Number(row[key]))
            if (step && index) return `H${x(index)}V${pointY}`
            return `${index ? 'L' : 'M'}${x(index)} ${pointY}`
          })
          .join('')
        const last = rows[rows.length - 1]
        return (
          <g key={key}>
            <path
              d={path}
              fill="none"
              stroke={strokeColors[keyIndex]}
              strokeWidth="2"
            />
            <circle
              cx={x(rows.length - 1)}
              cy={y(Number(last[key]))}
              r="4"
              fill={strokeColors[keyIndex]}
            />
          </g>
        )
      })}
    </svg>
  )
}

function DaysPlayedChart() {
  const rows = data.daysPlayed
  const width = 680
  const height = 240
  const left = 16
  const right = 16
  const top = 22
  const bottom = 30
  const max = Math.max(...rows.map((row) => row.players))
  const barWidth = (width - left - right) / rows.length

  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {rows.map((row, index) => {
        const barHeight = ((height - top - bottom) * row.players) / max
        const barX = left + index * barWidth + 6
        return (
          <g key={row.days}>
            <rect
              x={barX}
              y={height - bottom - barHeight}
              width={barWidth - 12}
              height={barHeight}
              rx="4"
              fill={index === 0 ? '#E85A6B' : '#9AA5B4'}
            />
            <text
              x={barX + (barWidth - 12) / 2}
              y={height - bottom - barHeight - 6}
              textAnchor="middle"
              className="bar-value"
            >
              {row.players}
            </text>
            <text
              x={barX + (barWidth - 12) / 2}
              y={height - 10}
              textAnchor="middle"
            >
              {row.days}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function DailyBars({ minutes, color }: { minutes: number[]; color: string }) {
  const width = 1360
  const height = 200
  const left = 40
  const right = 10
  const top = 12
  const bottom = 28
  const max = Math.max(60, ...minutes)
  const barWidth = (width - left - right) / minutes.length

  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {[0, 0.5, 1].map((fraction) => {
        const lineY = top + (1 - fraction) * (height - top - bottom)
        return (
          <g key={fraction}>
            <line
              x1={left}
              x2={width - right}
              y1={lineY}
              y2={lineY}
              stroke="#E3E8EE"
            />
            <text x={left - 6} y={lineY + 4} textAnchor="end">
              {Math.round(max * fraction)}
            </text>
          </g>
        )
      })}
      {minutes.map((minute, index) => {
        const barHeight = ((height - top - bottom) * minute) / max
        return (
          <g key={index}>
            {minute > 0 && (
              <rect
                x={left + index * barWidth + 2}
                y={height - bottom - barHeight}
                width={barWidth - 4}
                height={barHeight}
                rx="3"
                fill={color}
              />
            )}
            {index % 7 === 0 && (
              <text
                x={left + index * barWidth + barWidth / 2}
                y={height - 8}
                textAnchor="middle"
              >
                {data.dailyPlayers[index].date}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function packGroup(items: Omit<PackedPlayer, 'x' | 'y'>[]) {
  const placed: PackedPlayer[] = []
  const sorted = [...items].sort((a, b) => b.r - a.r)

  sorted.forEach((item, index) => {
    if (!index) {
      placed.push({ ...item, x: 0, y: 0 })
      return
    }
    for (let attempt = 0; attempt < 20000; attempt += 1) {
      const angle = attempt * 0.35
      const distance = 1.2 * Math.sqrt(attempt) * 2.2
      const x = distance * Math.cos(angle)
      const y = distance * Math.sin(angle)
      if (
        placed.every(
          (point) =>
            Math.hypot(point.x - x, point.y - y) >=
            point.r + item.r + 1.5,
        )
      ) {
        placed.push({ ...item, x, y })
        return
      }
    }
  })

  const ext = placed.reduce(
    (range, point) => ({
      x0: Math.min(range.x0, point.x - point.r),
      x1: Math.max(range.x1, point.x + point.r),
      y0: Math.min(range.y0, point.y - point.r),
      y1: Math.max(range.y1, point.y + point.r),
    }),
    { x0: 0, x1: 0, y0: 0, y1: 0 },
  )
  return { placed, ext }
}

function PlayerBubbleChart({ onPlayer }: { onPlayer: (id: string) => void }) {
  const chart = useMemo(() => {
    const groups = [
      { key: 'left', name: '떠남', color: '#E85A6B' },
      { key: 'stay', name: '남음', color: '#1B9AD1' },
      { key: 'new', name: '판정 전', color: '#9B5DD6' },
    ]
    const radius = (minutes: number) => 2 + 0.85 * Math.sqrt(minutes / 10)
    const packs = groups.map((group) =>
      packGroup(
        data.allPlayers
          .filter((player) => player.status === group.key)
          .map((player) => ({ ...player, r: radius(player.mins) })),
      ),
    )
    const gap = 70
    const top = 46
    const height =
      Math.max(...packs.map((pack) => pack.ext.y1 - pack.ext.y0)) + top + 12
    let cursor = 20
    const offsets = packs.map((pack) => {
      const offset = cursor - pack.ext.x0
      cursor += pack.ext.x1 - pack.ext.x0 + gap
      return offset
    })
    return {
      groups,
      packs,
      offsets,
      top,
      width: cursor - gap + 20,
      height,
    }
  }, [])

  const playerIds = useMemo(
    () => new Set(data.players.map((player) => player.id)),
    [],
  )

  return (
    <svg
      viewBox={`0 0 ${chart.width} ${chart.height}`}
      aria-label="플레이어 187명 분포"
    >
      {chart.packs.map((pack, groupIndex) => {
        const group = chart.groups[groupIndex]
        const centerX =
          chart.offsets[groupIndex] + (pack.ext.x0 + pack.ext.x1) / 2
        const centerY =
          chart.top -
          pack.ext.y0 +
          (chart.height -
            chart.top -
            12 -
            (pack.ext.y1 - pack.ext.y0)) /
            2
        return (
          <g key={group.key}>
            <text
              x={centerX}
              y="24"
              textAnchor="middle"
              className="group-label"
              style={{ fill: group.color }}
            >
              {group.name} {pack.placed.length}명
            </text>
            {pack.placed.map((player) => {
              const clickable = playerIds.has(player.id)
              const playerType = player.type as TypeKey | null
              return (
                <circle
                  key={player.id}
                  cx={chart.offsets[groupIndex] + player.x}
                  cy={centerY + player.y}
                  r={player.r}
                  fill={group.color}
                  fillOpacity={player.middle ? 0.95 : 0.3}
                  stroke="#FFFFFF"
                  strokeWidth="1"
                  className={clickable ? 'bubble clickable' : 'bubble'}
                  onClick={
                    clickable ? () => onPlayer(player.id) : undefined
                  }
                  role={clickable ? 'button' : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onKeyDown={
                    clickable
                      ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ')
                            onPlayer(player.id)
                        }
                      : undefined
                  }
                >
                  <title>
                    {player.id} · 전체 {format(player.mins)}분
                    {player.middle ? ' · 중간 유저' : ''}
                    {playerType && playerType !== 'S'
                      ? ` · ${typeInfo[playerType].name}`
                      : ''}
                  </title>
                </circle>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}

function PatternChart({
  typeFilter,
  onPlayer,
}: {
  typeFilter: TypeKey | null
  onPlayer: (id: string) => void
}) {
  const pattern = data.pattern
  const width = 1360
  const height = 400
  const left = 90
  const right = 90
  const top = 46
  const bottom = 34
  const x = (index: number) =>
    left + (index * (width - left - right)) / (pattern.axes.length - 1)
  const transform = (index: number, value: number) =>
    pattern.axes[index].log ? Math.log10(value + 1) : value
  const ranges = pattern.axes.map((_, index) => {
    const values = pattern.rows.map((row) => transform(index, row.v[index]))
    return [Math.min(...values), Math.max(...values)]
  })
  const y = (index: number, value: number) => {
    const [low, high] = ranges[index]
    const fraction =
      high > low ? (transform(index, value) - low) / (high - low) : 0.5
    return top + (1 - fraction) * (height - top - bottom)
  }
  const order = ['D', 'C', 'B', 'A']
  const rows = [...pattern.rows].sort(
    (a, b) => order.indexOf(a.type) - order.indexOf(b.type),
  )

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-label="떠난 35명의 행동 패턴"
    >
      {pattern.axes.map((axis, index) => {
        const values = pattern.rows.map((row) => row.v[index])
        return (
          <g key={axis.label}>
            <line
              x1={x(index)}
              x2={x(index)}
              y1={top}
              y2={height - bottom}
              stroke="#C9D1DB"
              strokeWidth="1.5"
            />
            <text
              x={x(index)}
              y="22"
              textAnchor="middle"
              className="axis-label"
            >
              {axis.label}
            </text>
            <text x={x(index) + 8} y={top + 4}>
              {format(Math.max(...values))}
              {axis.unit}
            </text>
            <text x={x(index) + 8} y={height - bottom + 4}>
              {format(Math.min(...values))}
              {axis.unit}
            </text>
          </g>
        )
      })}
      {rows.map((row) => {
        const key = row.type as TypeKey
        const active = !typeFilter || typeFilter === key
        const path = row.v
          .map(
            (value, index) =>
              `${index ? 'L' : 'M'}${x(index)} ${y(index, value)}`,
          )
          .join('')
        return (
          <path
            key={row.id}
            d={path}
            className="pattern-line"
            stroke={colors[key]}
            opacity={active ? (typeFilter ? 0.9 : 0.5) : 0.07}
            onClick={() => onPlayer(row.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ')
                onPlayer(row.id)
            }}
          >
            <title>
              {row.id} · {typeInfo[key].name}
            </title>
          </path>
        )
      })}
    </svg>
  )
}

export default function App() {
  const initialHash = window.location.hash.slice(1)
  const [page, setPage] = useState<Page>(
    ['overview', 'types', 'player'].includes(initialHash)
      ? (initialHash as Page)
      : 'overview',
  )
  const [typeFilter, setTypeFilter] = useState<TypeKey | null>(null)
  const [currentPlayer, setCurrentPlayer] = useState(
    data.churnTypes[0].example,
  )

  useEffect(() => {
    const updatePage = () => {
      const hash = window.location.hash.slice(1)
      setPage(
        ['overview', 'types', 'player'].includes(hash)
          ? (hash as Page)
          : 'overview',
      )
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', updatePage)
    return () => window.removeEventListener('hashchange', updatePage)
  }, [])

  const go = (next: Page) => {
    if (window.location.hash === `#${next}`) {
      setPage(next)
      window.scrollTo(0, 0)
    } else {
      window.location.hash = next
    }
  }

  const openPlayer = (id: string) => {
    setCurrentPlayer(id)
    go('player')
  }

  const selectedPlayer =
    data.players.find((player) => player.id === currentPlayer) ??
    data.players[0]
  const selectedType = typeInfo[selectedPlayer.type as TypeKey]
  const filteredPlayers = data.players.filter(
    (player) => !typeFilter || player.type === typeFilter,
  )

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="brand">
          <span className="eyebrow">TEAM INTERLINK</span>
          <b>Akkadia 이탈 대시보드</b>
        </div>
        <nav className="nav" aria-label="화면">
          <button
            type="button"
            aria-pressed={page === 'overview'}
            onClick={() => go('overview')}
          >
            ① 전체 요약
          </button>
          <button
            type="button"
            aria-pressed={page === 'types'}
            onClick={() => go('types')}
          >
            ② 이탈 유형
          </button>
          <button
            type="button"
            aria-pressed={page === 'player'}
            onClick={() => go('player')}
          >
            ③ 한 명의 기록
          </button>
        </nav>
      </header>

      {page === 'overview' && (
        <main className="page">
          <div className="page-head">
            <div className="crumb">전체</div>
            <h1>
              판정할 수 있는 {data.summary.judged}명 중{' '}
              {data.summary.stayed}명만 마지막 주까지 남았다
            </h1>
          </div>

          <div className="row">
            <div className="card kpi">
              <span className="label">전체 유저</span>
              <span className="value">{data.summary.total}명</span>
              <span className="note">
                {data.period.start}~{data.period.end}
              </span>
            </div>
            <div className="card kpi">
              <span className="label">중간 유저</span>
              <span className="value">{data.summary.middle}명</span>
              <span className="note">
                애매 {data.summary.middleUnclear}명은 분석 제외
              </span>
            </div>
            <button
              type="button"
              className="card kpi clickable-kpi"
              onClick={() => go('types')}
            >
              <span className="label">이탈 (중간 유저)</span>
              <span className="value churn-value">
                {data.summary.middleChurn}명
              </span>
              <span className="note">누르면 이탈 유형으로 →</span>
            </button>
            <div className="card kpi">
              <span className="label">정착 (중간 유저)</span>
              <span className="value">{data.summary.middleSettled}명</span>
              <span className="note">마지막 7일에도 꾸준히 접속</span>
            </div>
          </div>

          <div className="card criteria">
            <b>나눈 기준</b>
            {data.criteria.map((criterion) => (
              <span key={criterion}>{criterion}</span>
            ))}
          </div>

          <section className="card chart">
            <h2>
              플레이어 {data.summary.total}명 한눈에 · 원 하나가 한 명,
              크기는 전체 플레이 시간
            </h2>
            <div className="legend">
              <span>
                <i className="dot churn-dot" />
                떠남
              </span>
              <span>
                <i className="dot settled-dot" />
                남음
              </span>
              <span>
                <i className="dot new-dot" />
                판정 전
              </span>
              <span>
                진한 원 = 중간 유저 · 떠난 중간 유저를 누르면 한 명의 기록
              </span>
            </div>
            <PlayerBubbleChart onPlayer={openPlayer} />
          </section>

          <div className="row">
            <section className="card chart">
              <h2>하루 접속자 수</h2>
              <LineChart
                rows={data.dailyPlayers as ChartRow[]}
                xKey="date"
                yKeys={['players']}
                strokeColors={['#1B9AD1']}
                unit="명"
              />
            </section>
            <section className="card chart">
              <h2>며칠 접속했나 (11/9까지 들어온 유저)</h2>
              <DaysPlayedChart />
            </section>
          </div>

          <section className="card chart">
            <h2>첫 접속 후 남아 있는 비율</h2>
            <div className="legend">
              <span>
                <i className="sw all-sw" />
                전체 유저
              </span>
              <span>
                <i className="sw settled-sw" />
                중간 유저
              </span>
            </div>
            <LineChart
              rows={data.survival as ChartRow[]}
              xKey="day"
              yKeys={['all', 'middle']}
              strokeColors={['#5F6B7A', '#1B9AD1']}
              max={100}
              unit="%"
              step
            />
          </section>
        </main>
      )}

      {page === 'types' && (
        <main className="page">
          <div className="page-head">
            <div className="crumb">
              <button type="button" onClick={() => go('overview')}>
                전체
              </button>
              <span>›</span>
              <span>이탈 유형</span>
            </div>
            <h1>이탈 {data.summary.middleChurn}명은 네 가지 유형으로 나뉜다</h1>
          </div>

          <div className="row">
            {data.churnTypes.map((type) => {
              const key = type.key as TypeKey
              return (
                <button
                  type="button"
                  className="card type-card"
                  key={key}
                  aria-pressed={typeFilter === key}
                  style={{ borderTopColor: colors[key] }}
                  onClick={() =>
                    setTypeFilter(typeFilter === key ? null : key)
                  }
                >
                  <h2>
                    {type.key} · {type.name}
                  </h2>
                  <span className="count" style={{ color: colors[key] }}>
                    {type.count}명
                  </span>
                  <span>{type.desc}</span>
                  <span className="fix">
                    <b>개입안</b> {type.fix}
                  </span>
                  <span className="evidence">근거: {type.evidence}</span>
                </button>
              )
            })}
          </div>

          <section className="card chart">
            <h2>
              떠난 {data.summary.middleChurn}명의 행동 패턴 · 선 하나가 한 명
            </h2>
            <div className="legend">
              {data.churnTypes.map((type) => (
                <span key={type.key}>
                  <i
                    className="sw"
                    style={{ background: colors[type.key as TypeKey] }}
                  />
                  {type.name} {type.count}명
                </span>
              ))}
            </div>
            <PatternChart typeFilter={typeFilter} onPlayer={openPlayer} />
            <span className="foot">
              위로 갈수록 값이 크다. 첫 7일 플레이, 사망, 제작, 파티 활동
              축은 값 차이가 커서 로그 눈금으로 그렸다. 위 유형 카드를 누르면
              그 유형만 진하게 보인다.
            </span>
          </section>

          <div className="row">
            {data.compare.map((comparison) => (
              <div className="card compare" key={comparison.label}>
                <span className="label">{comparison.label} (중앙값)</span>
                <div className="pair">
                  <span className="churn-text">{comparison.churn}</span>
                  <span className="vs">이탈 vs 정착</span>
                  <span className="settled-text">{comparison.settled}</span>
                </div>
              </div>
            ))}
          </div>

          <section className="card">
            <h2>
              플레이어 목록 (
              {typeFilter ? `${typeInfo[typeFilter].name} ` : ''}
              {filteredPlayers.length}명) · 누르면 한 명의 기록
            </h2>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>유저</th>
                    <th>유형</th>
                    <th>접속 일수</th>
                    <th>첫 7일 플레이</th>
                    <th>사망</th>
                    <th>제작</th>
                    <th>마지막 접속</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlayers.map((player) => (
                    <tr
                      className="click-row"
                      key={player.id}
                      onClick={() => openPlayer(player.id)}
                    >
                      <td>{player.id}</td>
                      <td>
                        <span
                          className="badge"
                          style={{
                            background: colors[player.type as TypeKey],
                          }}
                        >
                          {typeInfo[player.type as TypeKey].name}
                        </span>
                      </td>
                      <td>{player.days}일</td>
                      <td>{format(player.first7)}분</td>
                      <td>{format(player.deaths)}</td>
                      <td>{format(player.crafts)}</td>
                      <td>{player.last}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      )}

      {page === 'player' && (
        <main className="page">
          <div className="page-head">
            <div className="crumb">
              <button type="button" onClick={() => go('overview')}>
                전체
              </button>
              <span>›</span>
              <button type="button" onClick={() => go('types')}>
                이탈 유형
              </button>
              <span>›</span>
              <span>{selectedPlayer.id}</span>
            </div>
            <div className="player-heading">
              <h1>
                {selectedPlayer.id} · {selectedType.name}
              </h1>
              <label>
                유저
                <select
                  value={selectedPlayer.id}
                  onChange={(event) => setCurrentPlayer(event.target.value)}
                >
                  {data.players.map((player) => (
                    <option value={player.id} key={player.id}>
                      {player.id} · {typeInfo[player.type as TypeKey].name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="row">
            {[
              ['접속 일수', `${selectedPlayer.days}일`],
              ['첫 7일 플레이', `${format(selectedPlayer.first7)}분`],
              [
                '전체 플레이',
                `${format(
                  selectedPlayer.daily.reduce(
                    (sum, minute) => sum + minute,
                    0,
                  ),
                )}분`,
              ],
              ['사망', format(selectedPlayer.deaths)],
              ['마지막 접속', selectedPlayer.last],
            ].map(([label, value]) => (
              <div className="card kpi" key={label}>
                <span className="label">{label}</span>
                <span className="value compact">{value}</span>
              </div>
            ))}
          </div>

          <section className="card chart">
            <h2>날짜별 플레이 시간 (분)</h2>
            <DailyBars
              minutes={selectedPlayer.daily}
              color={colors[selectedPlayer.type as TypeKey]}
            />
          </section>

          <section className="card">
            <h2>이 유형의 개입안</h2>
            {selectedPlayer.type === 'S' ? (
              <div>정착 유저라 개입안이 없다.</div>
            ) : (
              <div>
                <b>{selectedType.fix}</b>
                <br />
                <span className="foot">근거: {selectedType.evidence}</span>
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  )
}
