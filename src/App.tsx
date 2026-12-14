import { useMemo, useState } from 'react'
import raw from '../data/hr_employees.csv?raw'
import { parseCsv, pct } from './csv.ts'
import { Bars, Card, Grid, Heat, Page, bandLabel, binEdges, inBin, points, type GridRow } from './desk.tsx'

type Person = {
  id: string
  department: string
  role: string
  tenure: string
  income: number
  satisfaction: string
  overtime: string
  attrition: string
}

const rows: Person[] = parseCsv(raw).map((row) => ({
  id: row.employee_id,
  department: row.department,
  role: row.job_role,
  tenure: row.tenure_years,
  income: Number(row.monthly_income),
  satisfaction: row.satisfaction,
  overtime: row.overtime,
  attrition: row.attrition,
}))
const departments = ['Sales', 'Finance', 'Technology', 'Operations', 'HR']
const overtimeValues = ['Yes', 'No']
const satisfactions = [...new Set(rows.map((row) => row.satisfaction))].sort((a, b) => Number(a) - Number(b))
const roles = [...new Set(rows.map((row) => row.role))].sort()
const incomeEdges = binEdges(rows.map((row) => row.income), 5)
const baseRate = rows.filter((row) => row.attrition === '1').length / rows.length

function rateOf(group: Person[]) {
  if (!group.length) return 0
  return group.filter((row) => row.attrition === '1').length / group.length
}
function leftCount(group: Person[]) {
  return group.filter((row) => row.attrition === '1').length
}

export default function App() {
  const [department, setDepartment] = useState('All')
  const [overtime, setOvertime] = useState('All')
  const [satisfaction, setSatisfaction] = useState('All')
  const [role, setRole] = useState('All')
  const [incomeBin, setIncomeBin] = useState<number | null>(null)

  const pass = (row: Person, skip: string) => (
    (skip === 'department' || department === 'All' || row.department === department) &&
    (skip === 'overtime' || overtime === 'All' || row.overtime === overtime) &&
    (skip === 'satisfaction' || satisfaction === 'All' || row.satisfaction === satisfaction) &&
    (skip === 'role' || role === 'All' || row.role === role) &&
    (skip === 'income' || inBin(row.income, incomeEdges, incomeBin))
  )
  const filtered = useMemo(() => rows.filter((row) => pass(row, '')), [department, incomeBin, overtime, role, satisfaction])
  const leave = leftCount(filtered)
  const rate = leave / Math.max(filtered.length, 1)
  const matrix = rows.filter((row) => (
    (satisfaction === 'All' || row.satisfaction === satisfaction) &&
    (role === 'All' || row.role === role) &&
    inBin(row.income, incomeEdges, incomeBin)
  ))
  const bar = (group: Person[], id: string, label: string) => ({
    id, label, value: rateOf(group), hint: `${leftCount(group)} of ${group.length}`,
  })
  const byDepartment = departments.map((name) => bar(rows.filter((row) => pass(row, 'department') && row.department === name), name, name))
  const byOvertime = overtimeValues.map((name) => bar(rows.filter((row) => pass(row, 'overtime') && row.overtime === name), name, name === 'Yes' ? 'Overtime' : 'No overtime'))
  const bySatisfaction = satisfactions.map((name) => bar(rows.filter((row) => pass(row, 'satisfaction') && row.satisfaction === name), name, `Score ${name}`))
  const byRole = roles.map((name) => bar(rows.filter((row) => pass(row, 'role') && row.role === name), name, name))
  const byIncome = incomeEdges.slice(0, -1).map((_, index) => bar(
    rows.filter((row) => pass(row, 'income') && inBin(row.income, incomeEdges, index)),
    String(index),
    bandLabel(incomeEdges, index, true),
  ))
  const maxHeat = Math.max(...departments.flatMap((rowName) => overtimeValues.map((colName) => rateOf(matrix.filter((row) => row.department === rowName && row.overtime === colName)))), 0.001)
  const cells = departments.flatMap((rowName) => overtimeValues.map((colName) => {
    const group = matrix.filter((row) => row.department === rowName && row.overtime === colName)
    const cellRate = rateOf(group)
    return { row: rowName, col: colName === 'Yes' ? 'Overtime' : 'No overtime', text: group.length ? pct(cellRate) : '—', title: `${leftCount(group)} of ${group.length} left`, level: cellRate / maxHeat }
  }))
  const hottest = [...byDepartment].sort((a, b) => b.value - a.value)[0]
  const gridRows: GridRow[] = filtered.map((row) => ({
    id: row.id,
    cells: {
      id: row.id,
      department: row.department,
      role: row.role,
      tenure: row.tenure,
      income: row.income.toLocaleString('en-US'),
      satisfaction: row.satisfaction,
      overtime: row.overtime,
      left: row.attrition === '1' ? 'Yes' : 'No',
    },
    detail: `Record ${row.id} is a synthetic ${row.role} in ${row.department}, tenure ${row.tenure} years, income $${row.income.toLocaleString('en-US')}, satisfaction ${row.satisfaction}, overtime ${row.overtime}. Attrition label: ${row.attrition === '1' ? 'yes' : 'no'}. This row is not a decision about one person’s job.`,
  }))
  const overtimeLabel = overtime === 'Yes' ? 'Overtime' : 'No overtime'
  const pills = [
    department !== 'All' ? { label: department, clear: () => setDepartment('All') } : null,
    overtime !== 'All' ? { label: overtimeLabel, clear: () => setOvertime('All') } : null,
    satisfaction !== 'All' ? { label: `Satisfaction ${satisfaction}`, clear: () => setSatisfaction('All') } : null,
    role !== 'All' ? { label: role, clear: () => setRole('All') } : null,
    incomeBin !== null ? { label: bandLabel(incomeEdges, incomeBin, true), clear: () => setIncomeBin(null) } : null,
  ].filter((item) => item !== null)

  function reset() {
    setDepartment('All'); setOvertime('All'); setSatisfaction('All'); setRole('All'); setIncomeBin(null)
  }

  return (
    <Page
      accent="#6d28d9"
      heat="#c2410c"
      eyebrow="People analytics"
      title="HR attrition"
      lede="Click a department and an overtime pair, then narrow by role, satisfaction, or pay band. Rates describe the group in this file."
      notice="These are group rates in a synthetic file. Do not use a score, a cell, or a row to decide about one person’s job."
      github="https://github.com/CHITRANGrai/HR-Attrition-Analysis"
      pills={pills}
      onReset={reset}
      kpis={[
        { label: 'People in view', value: filtered.length.toLocaleString(), hint: `${pct(filtered.length / rows.length)} of 650` },
        { label: 'Attrition count', value: leave.toLocaleString(), hint: '113 in the full file' },
        { label: 'Attrition rate', value: pct(rate), hint: points(rate, baseRate) },
        { label: 'On overtime', value: pct(filtered.filter((row) => row.overtime === 'Yes').length / Math.max(filtered.length, 1)), hint: 'Share of this slice' },
      ]}
      reading={filtered.length
        ? `This view has ${filtered.length.toLocaleString()} people and ${leave.toLocaleString()} attrition labels, a ${pct(rate)} rate, ${points(rate, baseRate)} (${pct(baseRate)} on the full file, 113 of 650). ${hottest ? `${hottest.label} is the highest department rate still open, at ${pct(hottest.value)} (${hottest.hint}).` : ''} Use the rate for the group.`
        : 'No rows match these filters. Clear a pill or reset the view.'}
    >
      <Card title="Department × overtime" hint="Each cell is the attrition rate. Click a cell to keep that pair." wide>
        <Heat
          rowLabels={departments}
          colLabels={['Overtime', 'No overtime']}
          cells={cells}
          active={department !== 'All' && overtime !== 'All' ? `${department}|${overtimeLabel}` : ''}
          onPick={(rowName, colName) => {
            const next = colName === 'Overtime' ? 'Yes' : 'No'
            if (department === rowName && overtime === next) { setDepartment('All'); setOvertime('All') }
            else { setDepartment(rowName); setOvertime(next) }
          }}
        />
      </Card>
      <Card title="Department" hint="Bar length is the attrition rate.">
        <Bars items={byDepartment.map((item) => ({ ...item, hint: `${pct(item.value)} · ${item.hint}` }))} active={department} onPick={setDepartment} />
      </Card>
      <Card title="Overtime">
        <Bars items={byOvertime.map((item) => ({ ...item, hint: `${pct(item.value)} · ${item.hint}` }))} active={overtime} onPick={setOvertime} />
      </Card>
      <Card title="Satisfaction">
        <Bars items={bySatisfaction.map((item) => ({ ...item, hint: `${pct(item.value)} · ${item.hint}` }))} active={satisfaction} onPick={setSatisfaction} />
      </Card>
      <Card title="Role">
        <Bars items={byRole.map((item) => ({ ...item, hint: `${pct(item.value)} · ${item.hint}` }))} active={role} onPick={setRole} />
      </Card>
      <Card title="Monthly income" hint="Equal-width bands of the full file. Bar length is the attrition rate inside the band." wide>
        <Bars items={byIncome.map((item) => ({ ...item, hint: `${pct(item.value)} · ${item.hint}` }))} active={incomeBin === null ? '' : String(incomeBin)} onPick={(id) => setIncomeBin(id === 'All' ? null : Number(id))} />
      </Card>
      <Card title="People in this view" wide>
        <Grid
          resetKey={pills.map((item) => item.label).join('|') || 'all'}
          columns={[{ key: 'id', label: 'Id' }, { key: 'department', label: 'Department' }, { key: 'role', label: 'Role' }, { key: 'tenure', label: 'Tenure' }, { key: 'income', label: 'Income' }, { key: 'satisfaction', label: 'Satisfaction' }, { key: 'overtime', label: 'Overtime' }, { key: 'left', label: 'Left' }]}
          rows={gridRows}
          toneKey="left"
        />
      </Card>
    </Page>
  )
}
