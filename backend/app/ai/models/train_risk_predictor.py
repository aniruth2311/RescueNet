"""
RescueNet Disaster Risk Prediction Training Pipeline
Phase 8: AI & Machine Learning Intelligence - Module 8.5

Trains a multi-feature tabular classification pipeline using:
- OneHotEncoder for disaster_type
- StandardScaler for environmental and infrastructure metrics
- RandomForestClassifier for non-linear risk level prediction

Target Classes:
- LOW
- MEDIUM
- HIGH
- CRITICAL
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
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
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
DATASET_FILE = DATASETS_DIR / "disaster_risk_dataset.csv"

SEED = 42

NUMERICAL_FEATURES = [
    "rainfall_mm",
    "water_level_m",
    "wind_speed_kmh",
    "earthquake_magnitude",
    "population_density",
    "vulnerability_index",
    "historical_frequency"
]

CATEGORICAL_FEATURES = [
    "disaster_type"
]

FEATURE_COLUMNS = NUMERICAL_FEATURES + CATEGORICAL_FEATURES
TARGET_COLUMN = "risk_level"

RISK_CLASSES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]


def train_and_evaluate():
    """
    Train and evaluate the Random Forest disaster risk prediction pipeline.
    """
    print("=" * 65)
    print("RESCUENET DISASTER RISK PREDICTOR - TRAINING & EVALUATION")
    print("=" * 65)

    if not DATASET_FILE.is_file():
        raise FileNotFoundError(f"Training dataset not found at {DATASET_FILE}")

    # 1. Load Dataset
    df = pd.read_csv(DATASET_FILE)
    print(f"Loaded dataset: {DATASET_FILE.name}")
    print(f"Total records: {len(df)}")
    print(f"Input features ({len(FEATURE_COLUMNS)}): {FEATURE_COLUMNS}")
    print(f"Target column: {TARGET_COLUMN}")

    # Ensure no target leakage
    assert TARGET_COLUMN not in FEATURE_COLUMNS, "Critical error: Target column found in features!"
    assert "synthetic_data" not in FEATURE_COLUMNS, "Critical error: Metadata column found in features!"

    X = df[FEATURE_COLUMNS].copy()
    y = df[TARGET_COLUMN].astype(str)

    print("\nTarget Risk Level Distribution:")
    for risk, count in y.value_counts().items():
        print(f"  - {risk:10s}: {count} ({count/len(df)*100:.2f}%)")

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

    # 3. Build Preprocessing & Classification Pipeline
    preprocessor = ColumnTransformer(
        transformers=[
            (
                "num",
                StandardScaler(),
                NUMERICAL_FEATURES
            ),
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                CATEGORICAL_FEATURES
            )
        ]
    )

    pipeline = Pipeline([
        ("preprocessor", preprocessor),
        (
            "classifier",
            RandomForestClassifier(
                n_estimators=100,
                max_depth=12,
                min_samples_split=4,
                min_samples_leaf=2,
                class_weight="balanced",
                random_state=SEED,
                n_jobs=-1
            )
        )
    ])

    # 4. Train Model
    print("\nTraining ColumnTransformer + RandomForestClassifier pipeline...")
    pipeline.fit(X_train, y_train)
    print("Training completed.")

    # 5. Evaluate on Held-out Test Set
    y_pred = pipeline.predict(X_test)

    acc = float(accuracy_score(y_test, y_pred))
    prec_macro = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
    prec_weighted = float(precision_score(y_test, y_pred, average="weighted", zero_division=0))
    rec_macro = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
    rec_weighted = float(recall_score(y_test, y_pred, average="weighted", zero_division=0))
    f1_macro = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    f1_weighted = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))

    report_dict = classification_report(y_test, y_pred, output_dict=True, zero_division=0)
    report_text = classification_report(y_test, y_pred, zero_division=0)
    classes_list = list(pipeline.classes_)
    cm = confusion_matrix(y_test, y_pred, labels=classes_list)

    print("\n" + "=" * 65)
    print("RISK MODEL EVALUATION RESULTS (HELD-OUT TEST SET)")
    print("=" * 65)
    print(f"Accuracy:           {acc:.4f} ({acc*100:.2f}%)")
    print(f"Precision (Macro):  {prec_macro:.4f}")
    print(f"Recall (Macro):     {rec_macro:.4f}")
    print(f"F1-Score (Macro):   {f1_macro:.4f}")
    print(f"F1-Score (Weighted):{f1_weighted:.4f}")

    print("\nDetailed Classification Report:")
    print(report_text)

    print("Confusion Matrix (Classes order:", classes_list, "):")
    print(cm)

    # 6. Save Artifacts
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    artifact_file = ARTIFACTS_DIR / "risk_predictor.joblib"
    models_file = MODELS_DIR / "risk_predictor.joblib"
    metadata_file = ARTIFACTS_DIR / "risk_predictor_metadata.json"

    # Save pipeline
    joblib.dump(pipeline, artifact_file)
    joblib.dump(pipeline, models_file)
    print(f"\nRisk model pipeline saved to: {artifact_file}")

    # Build Metadata
    metadata = {
        "model_name": "RescueNet Disaster Risk Predictor",
        "algorithm": "ColumnTransformer(StandardScaler + OneHotEncoder) + RandomForestClassifier",
        "version": "1.0.0",
        "dataset_filename": DATASET_FILE.name,
        "training_timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "total_dataset_rows": len(df),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "random_seed": SEED,
        "input_features": FEATURE_COLUMNS,
        "numerical_features": NUMERICAL_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "target_column": TARGET_COLUMN,
        "supported_risk_classes": classes_list,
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
            for cls in classes_list
            if cls in report_dict
        },
        "confusion_matrix": cm.tolist(),
        "synthetic_warning": (
            "Model was trained on synthetic environmental, demographic, and infrastructure datasets. "
            "Risk forecasts are experimental algorithmic simulations and must not be treated as real-world "
            "hydrological, seismic, or meteorological emergency determinations."
        )
    }

    with open(metadata_file, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"Metadata saved to: {metadata_file}")

    # Also copy metadata into MODELS_DIR for convenience
    with open(MODELS_DIR / "risk_predictor_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return metadata


if __name__ == "__main__":
    train_and_evaluate()
