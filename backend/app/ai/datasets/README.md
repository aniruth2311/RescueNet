# RescueNet Synthetic Disaster Datasets

## Purpose & Disclaimer
The datasets in this directory are purely **SYNTHETIC** simulations generated for local prototyping, testing, and training of RescueNet's Phase 8 machine learning models. 

> [!WARNING]
> None of the data points contained herein represent real-world emergency measurements, live meteorological observations, or validated sensor feeds. All rows are explicitly labeled with `synthetic_data = True`.

---

## 1. Datasets Summary

### A. `disaster_nlp_dataset.csv`
- **Purpose**: Training text classification models for disaster category identification and severity rating from incident descriptions.
- **Total Records**: 1,400 rows
- **Columns**:
  - `description` (str): Synthetic citizen or field dispatch report describing the emergency.
  - `disaster_type` (str): Target disaster category (Flood, Earthquake, Cyclone, Wildfire, Landslide, Industrial Accident, Building Collapse).
  - `severity` (str): Target incident severity (LOW, MEDIUM, HIGH, CRITICAL).
  - `location_context` (str): Simulated neighborhood or infrastructure zone where the incident occurred.
  - `synthetic_data` (bool): `True` for all synthetic records.

### B. `disaster_risk_dataset.csv`
- **Purpose**: Training multi-variable risk classification models (Random Forest).
- **Total Records**: 2,800 rows
- **Columns**:
  - `rainfall_mm` (float): Simulated 24-hour rainfall in millimeters (0.0 to 380.0 mm).
  - `water_level_m` (float): Simulated flood/canal water level in meters (0.0 to 6.0 m).
  - `wind_speed_kmh` (float): Simulated sustained wind speed in km/h (5.0 to 240.0 km/h).
  - `earthquake_magnitude` (float): Simulated Richter scale seismic magnitude (0.0 to 8.2).
  - `population_density` (int): Simulated urban/rural density in persons per sq. km (800 to 35,000).
  - `vulnerability_index` (float): Socio-economic and structural vulnerability index (0.100 to 0.980).
  - `historical_frequency` (int): Simulated 5-year historical disaster recurrence count (0 to 12).
  - `disaster_type` (str): Primary disaster category.
  - `risk_level` (str): Target composite risk classification (LOW, MEDIUM, HIGH, CRITICAL).
  - `synthetic_data` (bool): `True` for all synthetic records.

---

## 2. Generation & Reproducibility
The datasets are generated using a deterministic pseudo-random process anchored with seed `42`.

To regenerate or validate the datasets from the backend directory:
```bash
python -m app.ai.datasets.generate_datasets
```
