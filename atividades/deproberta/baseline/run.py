import argparse
import csv
import hashlib
import json
import platform
from pathlib import Path

import numpy
import scipy
import sklearn
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
from sklearn.pipeline import make_pipeline


LABELS = (0, 1, 2)
LABEL_NAMES = {0: "severe", 1: "moderate", 2: "not depression"}
SPLITS = ("train", "dev", "test")


def read_split(path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if set(reader.fieldnames or []) != {"pid", "text", "labels"}:
            raise ValueError(f"Colunas inesperadas em {path.name}")
        rows = [(row["pid"], row["text"], int(row["labels"])) for row in reader]
    if {label for _, _, label in rows} != set(LABELS):
        raise ValueError(f"São esperadas as três classes no arquivo {path.name}")
    if len({pid for pid, _, _ in rows}) != len(rows):
        raise ValueError(f"Há identificadores repetidos em {path.name}")
    return rows


def normalized_texts(rows):
    return {" ".join(text.casefold().split()) for _, text, _ in rows}


def score(model, rows):
    _, texts, labels = zip(*rows)
    predictions = model.predict(texts)
    class_scores = f1_score(labels, predictions, labels=LABELS, average=None, zero_division=0)
    return {
        "macro_f1": float(class_scores.mean()),
        "accuracy": float(accuracy_score(labels, predictions)),
        "f1_by_class": dict(zip(LABEL_NAMES.values(), class_scores.tolist())),
        "confusion_matrix": confusion_matrix(labels, predictions, labels=LABELS).tolist(),
    }


def evaluate(directory):
    files = {split: directory / f"{split}.csv" for split in SPLITS}
    train, dev, test = (read_split(files[split]) for split in SPLITS)
    dev_texts, test_texts = normalized_texts(dev), normalized_texts(test)
    evaluation_ids = {pid for pid, _, _ in dev + test}
    evaluation_texts = dev_texts | test_texts
    clean_train = [
        (pid, text, label) for pid, text, label in train
        if pid not in evaluation_ids and " ".join(text.casefold().split()) not in evaluation_texts
    ]
    _, train_texts, train_labels = zip(*clean_train)
    models = {
        "majority": DummyClassifier(strategy="most_frequent"),
        "tfidf_logistic": make_pipeline(
            TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True),
            LogisticRegression(C=1.0, class_weight="balanced", solver="lbfgs", max_iter=1000),
        ),
    }
    results = {}
    for name, model in models.items():
        model.fit(train_texts, train_labels)
        results[name] = {"dev": score(model, dev), "test": score(model, test)}

    return {
        "task": "DepSign LT-EDI 2022",
        "environment": {
            "python": platform.python_version(),
            "numpy": numpy.__version__,
            "scipy": scipy.__version__,
            "scikit_learn": sklearn.__version__,
        },
        "label_order": list(LABEL_NAMES.values()),
        "files_sha256": {
            split: hashlib.sha256(path.read_bytes()).hexdigest() for split, path in files.items()
        },
        "examples": {
            "train_published": len(train),
            "train_used": len(clean_train),
            "train_excluded": len(train) - len(clean_train),
            "dev": len(dev),
            "test": len(test),
            "dev_test_shared_normalized_texts": len(dev_texts & test_texts),
        },
        "results": results,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Mede dois baselines textuais no DepSign.")
    parser.add_argument("dataset", type=Path, help="Diretório data/preprocessed_dataset dos autores.")
    report = evaluate(parser.parse_args().dataset)
    print(json.dumps(report, ensure_ascii=False, indent=2))
