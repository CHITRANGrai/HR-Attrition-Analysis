# HR Analytics & Employee Attrition

Portfolio project using Python, SQL and Power BI.

## Files
- `data/hr_employees.csv` — 650-row synthetic dataset
- `notebooks/02_domain_analysis.ipynb` — domain-specific data quality checks, KPI analysis and visualizations
- `sql/domain_analysis.sql` — domain-specific SQL examples
- `powerbi/domain_dashboard_spec.md` — report pages and DAX measure suggestions
- `docs/domain_recommendations.md` — business hypotheses and responsible-use notes

## Key metrics
Headcount, exits, attrition rate, tenure cohorts, satisfaction and overtime.

## Run the notebook
From the repository root:
```bash
pip install -r requirements.txt
cd notebooks
jupyter lab
```
Open `02_domain_analysis.ipynb` and run all cells. The notebook reads the dataset from `../data/` and exports cleaned tables to `../data/processed/`.

## Data notice
Synthetic demonstration data only. It does not represent real people, customers, employees, transactions or patients. Results are illustrative and must not be presented as real-world findings.

## Business interpretation
Department and tenure differences are investigation signals, not performance verdicts. Review onboarding, role clarity and workload context. Do not use model scores to make individual employment decisions. Use aggregated, governed HR data and assess fairness.

## Power BI
Follow `powerbi/domain_dashboard_spec.md`, reconcile measures against Python and SQL, and save a native PBIX file using Power BI Desktop. PBIX files are not generated automatically here.

## Fine-tune

`lab/finetune.py` turns each employee row into a sentence and fine-tunes `prajjwal1/bert-tiny` from its pretrained weights. The test split matches the random-forest notebook (`random_state=42`, 25% held out). Training uses a leave-class weight of 2. Torch is listed in `requirements-train.txt`, not in `requirements.txt`.

```bash
pip install -r requirements-train.txt
python lab/finetune.py
```

On the held-out 163 rows, always predicting stay scores 0.828 accuracy and 0.453 macro F1. The random forest scores 0.755 accuracy, 0.614 macro F1, and ROC-AUC 0.713. The fine-tune scores 0.810 accuracy and 0.599 macro F1. It does not beat the majority baseline on accuracy. The result is in `public/finetune.json`. It is for this synthetic set only. Do not use it for one person's employment decision.

## Author
Chitrang

## Measured findings (synthetic dataset)

The notebooks were executed successfully against the included synthetic dataset (650 employee records). Figures below are calculated from the committed CSV and are for portfolio demonstration only.

- **Employees in sample:** 650.
- **Employees marked as attrition:** 113.
- **Overall attrition rate:** 17.4%.
- **Highest department attrition rate:** Sales, 20.8% (27 of 130 employees).
- **Technology attrition rate:** 17.6% (23 of 131 employees).
- **Overtime group attrition rate:** 16.3% among employees marked as working overtime.

**Interpretation:** Sales has the highest observed department rate in this sample. This is a descriptive signal for further investigation, not evidence that department or overtime causes attrition. Do not use the sample model to make decisions about individual employees.

> Data is synthetic. No real employee records are included.

## Power BI report status

The report layout and DAX measures are specified in [powerbi/domain_dashboard_spec.md](powerbi/domain_dashboard_spec.md). A genuine Power BI Desktop report (.pbix) and screenshots have not yet been added.
