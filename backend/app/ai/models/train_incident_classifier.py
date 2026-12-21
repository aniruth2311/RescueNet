"""
RescueNet Incident Category Classification Training Pipeline
Phase 8: AI & Machine Learning Intelligence - Module 8.3

Trains an NLP pipeline using TF-IDF vectorization and Logistic Regression
to classify emergency descriptions into one of the 7 supported disaster categories:
- Flood
- Earthquake
- Cyclone
- Wildfire
- Landslide
- Industrial Accident
- Building Collapse
"""

import os
import sys
import json
from datetime import datetime, timezone
from pathlib import Path
import joblib
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
DATASETS_DIR = BASE_DIR / "datasets"
MODELS_DIR = BASE_DIR / "models"
ARTIFACTS_DIR = BASE_DIR / "artifacts"
DATASET_FILE = DATASETS_DIR / "disaster_nlp_dataset.csv"

SEED = 42

DISASTER_CATEGORIES = [
    "Flood",
    "Earthquake",
    "Cyclone",
    "Wildfire",
    "Landslide",
    "Industrial Accident",
    "Building Collapse"
]


def train_and_evaluate():
    """
    Train and evaluate the incident classification model on the synthetic NLP dataset.
    """
    print("=" * 65)
    print("RESCUENET INCIDENT CLASSIFIER - TRAINING & EVALUATION")
    print("=" * 65)

    if not DATASET_FILE.is_file():
        raise FileNotFoundError(f"Training dataset not found at {DATASET_FILE}")

    # 1. Load Dataset
    df = pd.read_csv(DATASET_FILE)
    print(f"Loaded dataset: {DATASET_FILE.name}")
    print(f"Total records: {len(df)}")
    print(f"Columns: {list(df.columns)}")

    # Ensure required columns
    assert "description" in df.columns, "Column 'description' missing from dataset!"
    assert "disaster_type" in df.columns, "Column 'disaster_type' missing from dataset!"

    X = df["description"].astype(str)
    y = df["disaster_type"].astype(str)

    print("\nTarget Class Distribution:")
    for cat, count in y.value_counts().items():
        print(f"  - {cat:20s}: {count} ({count/len(df)*100:.1f}%)")

    # 2. Stratified Train/Test Split (80% Train, 20% Test)
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.20,
        random_state=SEED,
        stratify=y
    )

    print(f"\nTraining samples: {len(X_train)}")
    print(f"Testing samples:  {len(X_test)}")

    # 3. Build Scikit-learn Pipeline
    # TF-IDF (1-gram and 2-gram, max 5000 features, sublinear term frequency) + Logistic Regression
    pipeline = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                ngram_range=(1, 2),
                max_features=5000,
                stop_words="english",
                sublinear_tf=True
            )
        ),
        (
            "classifier",
            LogisticRegression(
                C=1.0,
                max_iter=1000,
                random_state=SEED,
                solver="lbfgs"
            )
        )
    ])

    # 4. Train Model
    print("\nTraining TF-IDF + Logistic Regression pipeline...")
    pipeline.fit(X_train, y_train)
    print("Training completed.")

    # 5. Evaluate on Held-out Test Set
    y_pred = pipeline.predict(X_test)
    y_prob = pipeline.predict_proba(X_test)

    acc = float(accuracy_score(y_test, y_pred))
    prec_macro = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
    prec_weighted = float(precision_score(y_test, y_pred, average="weighted", zero_division=0))
    rec_macro = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
    rec_weighted = float(recall_score(y_test, y_pred, average="weighted", zero_division=0))
    f1_macro = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    f1_weighted = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))

    report_dict = classification_report(y_test, y_pred, output_dict=True, zero_division=0)
    report_text = classification_report(y_test, y_pred, zero_division=0)
    cm = confusion_matrix(y_test, y_pred, labels=pipeline.classes_)

    print("\n" + "=" * 65)
    print("MODEL EVALUATION RESULTS (HELD-OUT TEST SET)")
    print("=" * 65)
    print(f"Accuracy:           {acc:.4f} ({acc*100:.2f}%)")
    print(f"Precision (Macro):  {prec_macro:.4f}")
    print(f"Recall (Macro):     {rec_macro:.4f}")
    print(f"F1-Score (Macro):   {f1_macro:.4f}")
    print(f"F1-Score (Weighted):{f1_weighted:.4f}")

    print("\nDetailed Classification Report:")
    print(report_text)

    print("Confusion Matrix (Classes order:", list(pipeline.classes_), "):")
    print(cm)

    # 6. Save Artifacts
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    artifact_file = ARTIFACTS_DIR / "incident_classifier.joblib"
    models_file = MODELS_DIR / "incident_classifier.joblib"
    metadata_file = ARTIFACTS_DIR / "incident_classifier_metadata.json"

    # Save pipeline
    joblib.dump(pipeline, artifact_file)
    joblib.dump(pipeline, models_file)
    print(f"\nModel pipeline saved to: {artifact_file}")

    # Build Metadata
    metadata = {
        "model_name": "RescueNet Incident Classifier",
        "algorithm": "TfidfVectorizer + LogisticRegression",
        "version": "1.0.0",
        "dataset_filename": DATASET_FILE.name,
        "training_timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "total_dataset_rows": len(df),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "random_seed": SEED,
        "supported_categories": list(pipeline.classes_),
        "metrics": {
            "accuracy": acc,
            "precision_macro": prec_macro,
            "precision_weighted": prec_weighted,
            "recall_macro": rec_macro,
            "recall_weighted": rec_weighted,
            "f1_macro": f1_macro,
            "f1_weighted": f1_weighted
        },
        "per_class_metrics": {
            cls: {
                "precision": report_dict[cls]["precision"],
                "recall": report_dict[cls]["recall"],
                "f1_score": report_dict[cls]["f1-score"],
                "support": report_dict[cls]["support"]
            }
            for cls in pipeline.classes_
            if cls in report_dict
        },
        "confusion_matrix": cm.tolist(),
        "synthetic_warning": (
            "Model was trained on synthetic emergency description templates. "
            "Predictions are experimental suggestions and must not be used as authoritative "
            "emergency dispatch decisions without human review."
        )
    }

    with open(metadata_file, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"Metadata saved to: {metadata_file}")

    # Also copy metadata into MODELS_DIR for convenience
    with open(MODELS_DIR / "incident_classifier_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return metadata


if __name__ == "__main__":
    train_and_evaluate()
