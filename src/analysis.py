from pathlib import Path
import numpy as np, pandas as pd
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, roc_auc_score

OUT=Path("outputs"); OUT.mkdir(exist_ok=True)
r=np.random.default_rng(17); n=1200
dept=r.choice(["Sales","Technology","Operations","Finance","HR"],n); tenure=r.integers(0,16,n); age=r.integers(21,61,n)
overtime=r.choice(["Yes","No"],n,p=[.32,.68]); satisfaction=r.integers(1,6,n); salary=r.normal(62000,18000,n).clip(25000,140000).round(0)
z=-2+.75*(overtime=="Yes")+.12*(satisfaction<=2)+.06*(tenure<2)+.25*(dept=="Sales"); prob=1/(1+np.exp(-z)); attrition=r.binomial(1,prob)
df=pd.DataFrame({"employee_id":range(1,n+1),"department":dept,"age":age,"tenure_years":tenure,"overtime":overtime,"satisfaction":satisfaction,"annual_salary":salary,"attrition":attrition})
df.to_csv(OUT/"employees.csv",index=False)
summary=df.groupby("department").agg(employees=("employee_id","count"),leavers=("attrition","sum"),attrition_rate=("attrition","mean")).reset_index(); summary.attrition_rate=(summary.attrition_rate*100).round(2); summary.to_csv(OUT/"department_attrition.csv",index=False)
plt.figure(figsize=(8,5)); plt.bar(summary.department,summary.attrition_rate); plt.ylabel("Attrition rate (%)"); plt.title("Attrition by Department"); plt.tight_layout(); plt.savefig(OUT/"attrition_by_department.png",dpi=150); plt.close()
X=df[["department","age","tenure_years","overtime","satisfaction","annual_salary"]]; y=df.attrition
prep=ColumnTransformer([("cat",OneHotEncoder(handle_unknown="ignore"),["department","overtime"]),("num",StandardScaler(),["age","tenure_years","satisfaction","annual_salary"])])
model=Pipeline([("prep",prep),("classifier",LogisticRegression(max_iter=1000,class_weight="balanced"))])
a,b,c,d=train_test_split(X,y,test_size=.25,random_state=42,stratify=y); model.fit(a,c); pred=model.predict(b); score=model.predict_proba(b)[:,1]
(OUT/"model_report.txt").write_text(classification_report(d,pred)+"\nROC-AUC: "+str(round(roc_auc_score(d,score),3)))
print("Overall attrition rate (%):",round(y.mean()*100,2)); print(summary.to_string(index=False)); print((OUT/"model_report.txt").read_text())