import { useMemo, useState } from 'react'
import raw from '../data/hr_employees.csv?raw'
import { parseCsv, pct, type Row } from './csv.ts'

const rows = parseCsv(raw)

export default function App() {
  const [department, setDepartment] = useState('All')
  const [overtime, setOvertime] = useState('All')
  const [picked, setPicked] = useState<string | null>(null)
  const departments = ['All', ...new Set(rows.map((row) => row.department))]

  const overtimeRows = useMemo(
    () => rows.filter((row) => overtime === 'All' || row.overtime === overtime),
    [overtime],
  )
  const filtered = useMemo(
    () => overtimeRows.filter((row) => department === 'All' || row.department === department),
    [department, overtimeRows],
  )
  const leavers = filtered.filter((row) => row.attrition === '1').length
  const rate = leavers / Math.max(filtered.length, 1)
  const byDepartment = departments.filter((name) => name !== 'All').map((name) => {
    const group = overtimeRows.filter((row) => row.department === name)
    const left = group.filter((row) => row.attrition === '1').length
    return { name, count: group.length, rate: group.length ? left / group.length : 0 }
  }).sort((a, b) => b.rate - a.rate)
  const roles = [...new Set(filtered.map((row) => row.job_role))]
  const byRole = roles.map((name) => {
    const group = filtered.filter((row) => row.job_role === name)
    const left = group.filter((row) => row.attrition === '1').length
    return { name, count: group.length, rate: group.length ? left / group.length : 0 }
  }).sort((a, b) => b.rate - a.rate)
  const maxRate = Math.max(...byDepartment.map((item) => item.rate), ...byRole.map((item) => item.rate), 0.001)
  const chosen = filtered.find((row) => row.employee_id === picked)

  return (
    <>
      <header className="top">
        <div>
          <p className="eyebrow">Synthetic employee rows</p>
          <strong>HR Attrition Analysis</strong>
        </div>
        <span>Click a department or overtime. These are group rates. Do not use them to decide about one person.</span>
      </header>
      <main>
        <section className="kpis">
          <article><b>{filtered.length.toLocaleString()}</b><span>People in view</span></article>
          <article><b>{leavers.toLocaleString()}</b><span>Attrition count</span></article>
          <article><b>{pct(rate)}</b><span>Attrition rate</span></article>
          <article><b>{pct(filtered.filter((row) => row.overtime === 'Yes').length / Math.max(filtered.length, 1))}</b><span>Share on overtime</span></article>
        </section>
        <section className="grid">
          <div className="card">
            <h2>Attrition by department</h2>
            <div className="chips">
              {departments.map((name) => (
                <button key={name} className={department === name ? 'on' : ''} type="button" onClick={() => { setDepartment(name); setPicked(null) }}>{name}</button>
              ))}
            </div>
            <div className="chips">
              {['All', 'Yes', 'No'].map((name) => (
                <button key={name} className={overtime === name ? 'on' : ''} type="button" onClick={() => { setOvertime(name); setPicked(null) }}>{name === 'All' ? 'Any overtime' : `Overtime ${name}`}</button>
              ))}
            </div>
            <div className="bars">
              {byDepartment.map((item) => (
                <button key={item.name} className={department === item.name ? 'bar on' : 'bar'} type="button" onClick={() => { setDepartment(department === item.name ? 'All' : item.name); setPicked(null) }}>
                  <span>{item.name}</span>
                  <span className="track"><span style={{ width: `${(item.rate / maxRate) * 100}%` }} /></span>
                  <b>{item.count ? `${pct(item.rate)} · ${item.count}` : '—'}</b>
                </button>
              ))}
            </div>
            <p className="muted">The full file is 113 of 650, or 17.4%. Sales is 27 of 130. Overtime is 52 of 320.</p>
          </div>
          <div className="card">
            <h2>Attrition by role in this view</h2>
            <div className="bars">
              {byRole.map((item) => (
                <div className="bar static" key={item.name}>
                  <span>{item.name}</span>
                  <span className="track"><span style={{ width: `${(item.rate / maxRate) * 100}%` }} /></span>
                  <b>{item.count ? `${pct(item.rate)} · ${item.count}` : '—'}</b>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="card">
          <h2>Rows in this view</h2>
          <table>
            <thead><tr><th>Id</th><th>Department</th><th>Role</th><th>Tenure</th><th>Income</th><th>Satisfaction</th><th>Overtime</th><th>Left</th></tr></thead>
            <tbody>
              {filtered.slice(0, 8).map((row) => (
                <tr key={row.employee_id} className={picked === row.employee_id ? 'on' : ''} onClick={() => setPicked(picked === row.employee_id ? null : row.employee_id)}>
                  <td>{row.employee_id}</td>
                  <td>{row.department}</td>
                  <td>{row.job_role}</td>
                  <td>{row.tenure_years}</td>
                  <td>{Number(row.monthly_income).toLocaleString()}</td>
                  <td>{row.satisfaction}</td>
                  <td>{row.overtime}</td>
                  <td className={row.attrition === '1' ? 'bad' : 'ok'}>{row.attrition === '1' ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Showing {Math.min(8, filtered.length)} of {filtered.length.toLocaleString()}. A row is a synthetic record, not a hiring or firing decision.</p>
          {chosen && <PersonNote row={chosen} />}
        </section>
      </main>
    </>
  )
}

function PersonNote({ row }: { row: Row }) {
  return (
    <p className="detail">
      Record {row.employee_id}: {row.job_role} in {row.department}, {row.tenure_years} years, satisfaction {row.satisfaction}, overtime {row.overtime}. Attrition label: {row.attrition === '1' ? 'yes' : 'no'}. This does not score one person’s job.
    </p>
  )
}
