import { useEffect, useMemo, useState } from 'react'

type Scores = { name: string; accuracy: number; precision: number; recall: number; f1: number }
type Example = { text: string; expected: string; predicted: string }
type FineTune = {
  rows: number
  train_rows: number
  test_rows: number
  epochs: number
  train_loss: number
  note: string
  baseline: Scores
  forest: Scores & { roc_auc: number }
  model: Scores
  examples: Example[]
  misses: Example[]
}

export default function App() {
  const [data, setData] = useState<FineTune | null>(null)
  const [onlyMisses, setOnlyMisses] = useState(true)
  const [picked, setPicked] = useState<Example | null>(null)

  useEffect(() => {
    fetch('/finetune.json')
      .then((response) => response.json())
      .then((payload: FineTune) => {
        setData(payload)
        setPicked(payload.misses[0] ?? payload.examples[0] ?? null)
      })
      .catch(() => setData(null))
  }, [])

  const shown = useMemo(() => {
    if (!data) return []
    return (onlyMisses ? data.misses : data.examples).slice(0, 12)
  }, [data, onlyMisses])

  if (!data) return <p className="lead">Loading the evaluation...</p>

  return (
    <>
      <header className="top">
        <strong>HR Attrition Analysis</strong>
        <span>650 synthetic employees. A fine-tune beside the random forest.</span>
      </header>
      <main className="layout">
        <section className="card">
          <h1>Recorded rates</h1>
          <p className="lead">113 of 650 employees left, 17.4% overall. Sales is 20.8% (27 of 130). Technology is 17.6% (23 of 131). Overtime is 16.3% (52 of 320).</p>
          <p className="muted">These are sample descriptions. Do not use a score for one person's employment decision.</p>
          <h2>A test sentence</h2>
          {picked && (
            <>
              <p>{picked.text}</p>
              <p>Expected {picked.expected}. Fine-tune predicted {picked.predicted}.</p>
            </>
          )}
          <div className="samples">
            <button className={onlyMisses ? 'on' : ''} type="button" onClick={() => setOnlyMisses(true)}>Misses</button>
            <button className={!onlyMisses ? 'on' : ''} type="button" onClick={() => setOnlyMisses(false)}>Test rows</button>
          </div>
          <div className="samples">
            {shown.map((row) => (
              <button key={row.text} type="button" onClick={() => setPicked(row)}>
                {row.expected} → {row.predicted} · {row.text}
              </button>
            ))}
          </div>
        </section>
        <section className="card">
          <h2>Same held-out split</h2>
          <p className="muted">{data.train_rows} train rows, {data.test_rows} test rows. {data.note} Ending train loss {data.train_loss} after {data.epochs} epochs.</p>
          <table>
            <thead>
              <tr><th>Model</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th></tr>
            </thead>
            <tbody>
              {[data.baseline, data.forest, data.model].map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>{row.accuracy.toFixed(3)}</td>
                  <td>{row.precision.toFixed(3)}</td>
                  <td>{row.recall.toFixed(3)}</td>
                  <td>{row.f1.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Random forest ROC-AUC on this split is {data.forest.roc_auc.toFixed(3)}. The fine-tune reads a sentence made from the same fields. It is not a production attrition model.</p>
        </section>
      </main>
    </>
  )
}
