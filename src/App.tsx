import { useMemo, useState } from 'react'
import raw from '../data/hr_employees.csv?raw'
import { parseCsv, pct } from './csv.ts'
import { Grid, Heat, Kpis, Panel, Pills, Reading, Shell, Stacks, bandLabel, binEdges, inBin, points, topStack, type GridRow } from './desk.tsx'

type Person = {
  id: string
  employee_id: string
  department: string
  job_role: string
  tenure_years: string
  monthly_income: string
  satisfaction: string
  overtime: string
  attrition: string
}

const rows: Person[] = parseCsv(raw).map((row) => ({
  id: row.employee_id,
  employee_id: row.employee_id,
  department: row.department,
  job_role: row.job_role,
  tenure_years: row.tenure_years,
  monthly_income: row.monthly_income,
  satisfaction: row.satisfaction,
  overtime: row.overtime,
  attrition: row.attrition,
}))
const departments = ['Sales', 'Finance', 'Technology', 'Operations', 'HR']
const overtimeValues = ['Yes', 'No']
const satisfactions = [...new Set(rows.map((row) => row.satisfaction))].sort((a, b) => Number(a) - Number(b))
const roles = [...new Set(rows.map((row) => row.job_role))].sort()
const incomeEdges = binEdges(rows.map((row) => Number(row.monthly_income)), 5)
const baseLeave = rows.filter((row) => row.attrition === '1').length
const baseRate = baseLeave / rows.length

function stack(group: typeof rows) {
  const leave = group.filter((row) => row.attrition === '1').length
  return { stay: group.length - leave, leave }
}

export default function App() {
  const [department, setDepartment] = useState('All')
  const [overtime, setOvertime] = useState('All')
  const [satisfaction, setSatisfaction] = useState('All')
  const [role, setRole] = useState('All')
  const [incomeBin, setIncomeBin] = useState<number | null>(null)
  const [picked, setPicked] = useState('')
  const [pin, setPin] = useState<{ name: string; rate: number; count: number } | null>(null)

  const pass = (row: (typeof rows)[number], skip: string) => (
    (skip === 'department' || department === 'All' || row.department === department) &&
    (skip === 'overtime' || overtime === 'All' || row.overtime === overtime) &&
    (skip === 'satisfaction' || satisfaction === 'All' || row.satisfaction === satisfaction) &&
    (skip === 'role' || role === 'All' || row.job_role === role) &&
    (skip === 'income' || inBin(Number(row.monthly_income), incomeEdges, incomeBin))
  )
  const filtered = useMemo(() => rows.filter((row) => pass(row, '')), [department, incomeBin, overtime, role, satisfaction])
  const leave = filtered.filter((row) => row.attrition === '1').length
  const rate = leave / Math.max(filtered.length, 1)
  const departmentRows = rows.filter((row) => pass(row, 'department'))
  const overtimeRows = rows.filter((row) => pass(row, 'overtime'))
  const satisfactionRows = rows.filter((row) => pass(row, 'satisfaction'))
  const roleRows = rows.filter((row) => pass(row, 'role'))
  const incomeRows = rows.filter((row) => pass(row, 'income'))
  const matrix = rows.filter((row) => (
    (satisfaction === 'All' || row.satisfaction === satisfaction) &&
    (role === 'All' || row.job_role === role) &&
    inBin(Number(row.monthly_income), incomeEdges, incomeBin)
  ))
  const byDepartment = departments.map((name) => ({ id: name, label: name, ...stack(departmentRows.filter((row) => row.department === name)) }))
  const byOvertime = overtimeValues.map((name) => ({ id: name, label: name === 'Yes' ? 'Overtime' : 'No overtime', ...stack(overtimeRows.filter((row) => row.overtime === name)) }))
  const bySatisfaction = satisfactions.map((name) => ({ id: name, label: `Score ${name}`, ...stack(satisfactionRows.filter((row) => row.satisfaction === name)) }))
  const byRole = roles.map((name) => ({ id: name, label: name, ...stack(roleRows.filter((row) => row.job_role === name)) }))
  const byIncome = incomeEdges.slice(0, -1).map((_, index) => ({ id: String(index), label: bandLabel(incomeEdges, index, true), ...stack(incomeRows.filter((row) => inBin(Number(row.monthly_income), incomeEdges, index))) }))
  const maxHeat = Math.max(...departments.flatMap((rowName) => overtimeValues.map((colName) => {
    const group = matrix.filter((row) => row.department === rowName && row.overtime === colName)
    return group.length ? group.filter((row) => row.attrition === '1').length / group.length : 0
  })), 0.001)
  const cells = departments.flatMap((rowName) => overtimeValues.map((colName) => {
    const group = matrix.filter((row) => row.department === rowName && row.overtime === colName)
    const left = group.filter((row) => row.attrition === '1').length
    const cellRate = group.length ? left / group.length : 0
    return { row: rowName, col: colName, text: pct(cellRate), title: `${left} of ${group.length} left`, level: cellRate / maxHeat, count: group.length }
  }))
  const best = topStack(byDepartment)
  const gridRows: GridRow[] = filtered.map((row) => ({
    id: row.id,
    cells: {
      id: row.employee_id,
      department: row.department,
      role: row.job_role,
      tenure: row.tenure_years,
      income: Number(row.monthly_income).toLocaleString(),
      satisfaction: row.satisfaction,
      overtime: row.overtime,
      left: row.attrition === '1' ? 'Yes' : 'No',
    },
    detail: `Record ${row.employee_id} is a synthetic ${row.job_role} in ${row.department}, tenure ${row.tenure_years} years, satisfaction ${row.satisfaction}, overtime ${row.overtime}. Attrition label: ${row.attrition === '1' ? 'yes' : 'no'}. This row is not a decision about one person’s job.`,
  }))
  const pills = [
    department !== 'All' ? { label: department, clear: () => setDepartment('All') } : null,
    overtime !== 'All' ? { label: overtime === 'Yes' ? 'Overtime' : 'No overtime', clear: () => setOvertime('All') } : null,
    satisfaction !== 'All' ? { label: `Satisfaction ${satisfaction}`, clear: () => setSatisfaction('All') } : null,
    role !== 'All' ? { label: role, clear: () => setRole('All') } : null,
    incomeBin !== null ? { label: bandLabel(incomeEdges, incomeBin, true), clear: () => setIncomeBin(null) } : null,
  ].filter((item) => item !== null)
  const reading = filtered.length
    ? `This view has ${filtered.length.toLocaleString()} people and ${leave.toLocaleString()} attrition labels, a ${pct(rate)} rate, ${points(rate, baseRate)} (${pct(baseRate)}, 113 of 650). ${best ? `${best.label} is the highest department rate still in play, at ${pct(best.leave / (best.stay + best.leave))} (${best.leave} of ${best.stay + best.leave}).` : ''} ${pin ? `Pinned slice “${pin.name}” was ${pct(pin.rate)} on ${pin.count.toLocaleString()} people.` : ''} Use the rate for the group. Do not use it to decide about one person.`
    : 'No rows match these filters. Clear a pill or reset the view.'

  function reset() {
    setDepartment('All'); setOvertime('All'); setSatisfaction('All'); setRole('All'); setIncomeBin(null); setPicked('')
  }

  return (
    <Shell
      mark="Analyst console"
      title="HR Attrition Analysis"
      lede="Click a department and overtime pair, then narrow by role, satisfaction, or income band."
      facts={['650 synthetic employees', '113 left · 17.4%', 'Sales 27 of 130 · overtime 52 of 320']}
      caution="These are group rates in a synthetic file. Do not use a score, a cell, or a row to decide about one person’s job."
      pinText={pin ? `Pinned: ${pin.name} · ${pct(pin.rate)} · ${pin.count.toLocaleString()} people` : null}
      pinLabel={pin ? 'Clear pin' : 'Pin this slice'}
      onPin={() => setPin(pin ? null : { name: pills.map((item) => item.label).join(', ') || 'Full file', rate, count: filtered.length })}
      onReset={reset}
      powerBi="https://github.com/CHITRANGrai/HR-Attrition-Analysis/tree/main/powerbi"
    >
      <Pills items={pills} />
      <Kpis items={[
        { label: 'People in view', value: filtered.length.toLocaleString(), hint: `${pct(filtered.length / rows.length)} of the file` },
        { label: 'Attrition count', value: leave.toLocaleString(), hint: '113 in the full file' },
        { label: 'Attrition rate', value: pct(rate), hint: points(rate, baseRate) },
        { label: 'On overtime', value: pct(filtered.filter((row) => row.overtime === 'Yes').length / Math.max(filtered.length, 1)), hint: 'Share of this slice' },
      ]} />
      <div className="layout">
        <Panel title="Department × overtime" hint="Full file: Sales is 20.8%, and overtime is 16.3% (52 of 320). Click a cell to keep that pair.">
          <Heat rowLabels={departments} colLabels={overtimeValues} cells={cells} active={department !== 'All' && overtime !== 'All' ? `${department}|${overtime}` : ''} head="110px" onPick={(rowName, colName) => {
            if (department === rowName && overtime === colName) { setDepartment('All'); setOvertime('All') } else { setDepartment(rowName); setOvertime(colName) }
            setPicked('')
          }} />
        </Panel>
        <Panel title="Department and overtime" hint="These stay available after you filter the other side, so you can change one without losing the rest.">
          <Stacks items={byDepartment} active={department} leaveName="left" stayName="stayed" onPick={(id) => { setDepartment(id); setPicked('') }} />
          <Stacks items={byOvertime} active={overtime} leaveName="left" stayName="stayed" onPick={(id) => { setOvertime(id); setPicked('') }} />
        </Panel>
        <Panel title="Satisfaction">
          <Stacks items={bySatisfaction} active={satisfaction} leaveName="left" stayName="stayed" onPick={(id) => { setSatisfaction(id); setPicked('') }} />
        </Panel>
        <Panel title="Role">
          <Stacks items={byRole} active={role} leaveName="left" stayName="stayed" onPick={(id) => { setRole(id); setPicked('') }} />
        </Panel>
        <Panel title="Monthly income" wide hint="Bands are equal spans of the full file. Bar length is headcount. The split is who stayed and who left.">
          <Stacks items={byIncome} active={incomeBin === null ? '' : String(incomeBin)} leaveName="left" stayName="stayed" onPick={(id) => { setIncomeBin(id === 'All' ? null : Number(id)); setPicked('') }} />
        </Panel>
        <Panel title="Rows in this view" wide>
          <Grid
            key={pills.map((item) => item.label).join('|') || 'all'}
            columns={[{ key: 'id', label: 'Id' }, { key: 'department', label: 'Department' }, { key: 'role', label: 'Role' }, { key: 'tenure', label: 'Tenure' }, { key: 'income', label: 'Income' }, { key: 'satisfaction', label: 'Satisfaction' }, { key: 'overtime', label: 'Overtime' }, { key: 'left', label: 'Left' }]}
            rows={gridRows}
            picked={picked}
            toneKey="left"
            onPick={setPicked}
          />
        </Panel>
      </div>
      <Reading text={reading} />
    </Shell>
  )
}
