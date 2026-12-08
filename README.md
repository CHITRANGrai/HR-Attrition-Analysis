# HR Attrition Analysis

A people-analytics project exploring workforce composition, employee turnover, satisfaction, tenure, overtime, and department-level attrition using synthetic data.

## Stack
Python, pandas, NumPy, Matplotlib, scikit-learn, SQL.

## Run
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python src/analysis.py
```

## Outputs
Synthetic employee data, department attrition summary, a chart, and a baseline classification report in `outputs/`.

## Questions explored
- What is the overall attrition rate?
- Which departments have higher turnover?
- How are tenure, overtime, and satisfaction associated with attrition?

## Responsible use
All records are fictional. The model is an educational demonstration, not a validated HR decision tool. Never use this toy model to make employment decisions. CSV outputs can be connected to Power BI.