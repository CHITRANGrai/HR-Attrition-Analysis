"""Fine-tune bert-tiny on text renderings of the 650 synthetic employee rows.

The test split is the same stratified split the evaluation notebook uses for the
random forest. Training uses the natural split and a leave-class weight of 2.
Scores are for this synthetic set.
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
import torch
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from transformers import BertConfig, BertForSequenceClassification, BertTokenizer

ROOT = Path(__file__).resolve().parents[1]
MODEL_NAME = "prajjwal1/bert-tiny"
LABELS = ["stay", "leave"]


def sentence(row: pd.Series) -> str:
    overtime = "works overtime" if row.overtime == "Yes" else "does not work overtime"
    return (
        f"{row.department} {row.job_role}, tenure {int(row.tenure_years)} years, "
        f"satisfaction {int(row.satisfaction)}, {overtime}."
    )


def encode(tokenizer, texts: list[str]):
    return tokenizer(texts, truncation=True, padding=True, max_length=48, return_tensors="pt")


def scores(y_true: list[str], y_pred: list[str]) -> dict:
    correct = sum(truth == pred for truth, pred in zip(y_true, y_pred))
    per_label = []
    for label in LABELS:
        gold = [index for index, truth in enumerate(y_true) if truth == label]
        hits = sum(y_pred[index] == label for index in gold)
        predicted = [index for index, pred in enumerate(y_pred) if pred == label]
        precision = hits / len(predicted) if predicted else 0
        recall = hits / len(gold) if gold else 0
        per_label.append((precision, recall))
    precision = sum(item[0] for item in per_label) / len(LABELS)
    recall = sum(item[1] for item in per_label) / len(LABELS)
    f1 = 0 if precision + recall == 0 else 2 * precision * recall / (precision + recall)
    return {
        "accuracy": round(correct / len(y_true), 3),
        "precision": round(precision, 3),
        "recall": round(recall, 3),
        "f1": round(f1, 3),
    }


def main() -> None:
    frame = pd.read_csv(ROOT / "data" / "hr_employees.csv")
    features = ["department", "job_role", "tenure_years", "monthly_income", "satisfaction", "overtime"]
    text = frame.apply(sentence, axis=1).tolist()
    labels = ["leave" if int(value) == 1 else "stay" for value in frame.attrition]
    index = list(range(len(frame)))
    train_i, test_i = train_test_split(index, test_size=0.25, random_state=42, stratify=labels)
    train_text = [text[i] for i in train_i]
    train_y = [labels[i] for i in train_i]
    test_text = [text[i] for i in test_i]
    test_y = [labels[i] for i in test_i]

    majority = max(set(train_y), key=train_y.count)
    baseline_pred = [majority] * len(test_y)

    numeric = ["tenure_years", "monthly_income", "satisfaction"]
    categorical = ["department", "job_role", "overtime"]
    prep = ColumnTransformer(
        [
            ("num", Pipeline([("imputer", SimpleImputer(strategy="median")), ("scale", StandardScaler())]), numeric),
            ("cat", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")), ("onehot", OneHotEncoder(handle_unknown="ignore"))]), categorical),
        ]
    )
    forest = Pipeline(
        [
            ("prep", prep),
            ("classifier", RandomForestClassifier(n_estimators=300, min_samples_leaf=4, class_weight="balanced", random_state=42)),
        ]
    )
    forest.fit(frame.iloc[train_i][features], [1 if label == "leave" else 0 for label in train_y])
    forest_prob = forest.predict_proba(frame.iloc[test_i][features])[:, 1]
    forest_pred = ["leave" if value == 1 else "stay" for value in forest.predict(frame.iloc[test_i][features])]

    tokenizer = BertTokenizer.from_pretrained(MODEL_NAME)
    config = BertConfig.from_pretrained(MODEL_NAME, num_labels=2)
    model = BertForSequenceClassification.from_pretrained(MODEL_NAME, config=config, ignore_mismatched_sizes=True)
    encoded = encode(tokenizer, train_text)
    label_ids = torch.tensor([LABELS.index(label) for label in train_y])
    class_weight = torch.tensor([1.0, 2.0])
    loss_fn = torch.nn.CrossEntropyLoss(weight=class_weight)
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-4)
    epochs = 8
    last_loss = 0.0
    order = list(range(len(train_text)))
    for _epoch in range(epochs):
        model.train()
        total = 0.0
        steps = 0
        for start in range(0, len(order), 16):
            batch_rows = order[start : start + 16]
            batch = {key: value[batch_rows] for key, value in encoded.items()}
            target = label_ids[batch_rows]
            optimizer.zero_grad()
            logits = model(**batch).logits
            loss = loss_fn(logits, target)
            loss.backward()
            optimizer.step()
            total += float(loss.detach())
            steps += 1
        last_loss = total / steps
        print(f"epoch {_epoch + 1} loss {last_loss:.4f}", flush=True)

    model.eval()
    with torch.no_grad():
        logits = model(**encode(tokenizer, test_text)).logits
    predicted = [LABELS[index] for index in logits.argmax(dim=1).tolist()]
    examples = [
        {"text": text, "expected": truth, "predicted": pred}
        for text, truth, pred in zip(test_text, test_y, predicted)
    ]
    result = {
        "name": f"Fine-tuned {MODEL_NAME}",
        "rows": int(len(frame)),
        "train_rows": len(train_text),
        "test_rows": len(test_text),
        "epochs": epochs,
        "train_loss": round(last_loss, 4),
        "note": "Training uses the natural train split and a leave-class weight of 2. The test split is not reweighted. The classifier head started from random weights.",
        "baseline": {"name": f"Always predict {majority}", **scores(test_y, baseline_pred)},
        "forest": {
            "name": "Random forest on the same split",
            "roc_auc": round(float(roc_auc_score([1 if label == "leave" else 0 for label in test_y], forest_prob)), 3),
            **scores(test_y, forest_pred),
        },
        "model": {"name": f"Fine-tuned {MODEL_NAME}", **scores(test_y, predicted)},
        "examples": examples,
        "misses": [row for row in examples if row["expected"] != row["predicted"]],
    }
    out = ROOT / "public" / "finetune.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps({"baseline": result["baseline"], "forest": result["forest"], "model": result["model"], "misses": len(result["misses"])}, indent=2))


if __name__ == "__main__":
    main()
