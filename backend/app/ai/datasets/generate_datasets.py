"""
RescueNet Synthetic Disaster Dataset Generator
Phase 8: AI & Machine Learning Intelligence - Module 8.2

Generates reproducible synthetic datasets for:
1. Incident Category Classification & Severity Prediction (disaster_nlp_dataset.csv)
2. Disaster Risk Prediction (disaster_risk_dataset.csv)

DISCLAIMER:
All generated data is strictly SYNTHETIC and simulated for algorithm demonstration
and local model training. It does not represent real emergency observations or
certified scientific measurements.
"""

import os
import sys
import random
import hashlib
from pathlib import Path
from typing import Dict, List, Tuple
import pandas as pd
import numpy as np

# Ensure root paths
DATASETS_DIR = Path(__file__).resolve().parent

# Supported disaster types aligned with RescueNet database
DISASTER_TYPES = [
    "Flood",
    "Earthquake",
    "Cyclone",
    "Wildfire",
    "Landslide",
    "Industrial Accident",
    "Building Collapse"
]

SEVERITY_LEVELS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
RISK_LEVELS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]

# Realistic urban & rural locations for location_context
LOCATION_CONTEXTS = [
    "Residential Lowland Colony", "Riverbank Settlement", "Commercial City Center",
    "Hillside Village Sector", "Coastal Fishing Harbor", "Industrial Corridor Zone B",
    "Old Town Market Square", "Suburban Apartment Complex", "Highway Flyover Junction",
    "Metro Station Plaza", "Port Warehouse District", "Mountain Pass Road",
    "Agricultural Farmland Sector", "Historic Downtown Quarter", "IT Park Boulevard"
]

# Varied vocabulary templates per disaster type and severity
NLP_TEMPLATES = {
    "Flood": {
        "LOW": [
            "Minor waterlogging reported on {loc} after light drizzle. Street puddles forming around drains.",
            "Water accumulation up to ankle level near {loc}. Traffic moving slowly but manageable.",
            "Storm water drains sluggish near {loc}. No houses affected, roads damp with minor pooling.",
            "Shallow standing water of a few inches observed at {loc}. Pedestrians advised caution."
        ],
        "MEDIUM": [
            "Continuous monsoon rain causing water to enter ground floor compounds across {loc}.",
            "Knee-deep flood water submerging inner lanes of {loc}. Vehicles stalling on main road.",
            "Canal overflow inundating low-lying pavements around {loc}. Power lines temporarily shut.",
            "Water levels rising steadily along {loc}. Local residents moving vehicles to elevated spots."
        ],
        "HIGH": [
            "Severe urban flooding inundating {loc}. Waist-deep water reported inside several residences.",
            "River breach spreading torrents through {loc}. Residents trapped on upper floors requiring boats.",
            "Rapidly rising water levels submerging transformers and ground floors across {loc}.",
            "Heavy downpour causes flash flooding across {loc}. Essential access roads completely cut off."
        ],
        "CRITICAL": [
            "Catastrophic flash flood sweeping through {loc}. Single-story structures submerged to roof line.",
            "Massive dam discharge causes raging torrents in {loc}. Multiple families stranded on rooftops awaiting air rescue.",
            "Submerged entire residential sector at {loc}. Swift currents washing away parked cars and debris.",
            "Life-threatening flood surge engulfs {loc}. Over 2 meters water depth with elderly citizens trapped."
        ]
    },
    "Earthquake": {
        "LOW": [
            "Mild tremor felt across {loc}. Hanging lights swinging slightly, no structural damage noticed.",
            "Slight ground vibration lasting 4 seconds reported at {loc}. Dishes rattled on shelves.",
            "Subtle earthquake tremors noticed by residents in upper floors of {loc}. No injuries or cracks.",
            "Minor seismic jolt recorded near {loc}. People stepped outside calmly, all structures safe."
        ],
        "MEDIUM": [
            "Moderate earthquake shakes {loc}. Visible hairline cracks on plaster walls and falling glassware.",
            "Noticeable tremors felt for 12 seconds in {loc}. Office workers evacuated to open grounds.",
            "Ground shaking caused boundary wall plaster cracks and broken flowerpots at {loc}.",
            "Felt strong shaking in multi-story apartments in {loc}. Elevator operations suspended as precaution."
        ],
        "HIGH": [
            "Strong earthquake causing deep structural cracks in multiple older buildings across {loc}.",
            "Severe tremors triggered partial boundary wall collapse and broken water pipelines in {loc}.",
            "Violent shaking damaged stairwells and dislodged masonry facade tiles near {loc}.",
            "Significant seismic tremor causes localized structural fractures and minor injuries from falling tiles at {loc}."
        ],
        "CRITICAL": [
            "Devastating major earthquake collapses two commercial buildings in {loc}. Multiple persons feared trapped.",
            "Massive seismic destruction across {loc}. Complete collapse of aging tenements with ruptured gas lines.",
            "Severe structural catastrophe in {loc}. Apartment block pancaked, heavy rubble blocking rescue access.",
            "Catastrophic earthquake leaves widespread devastation at {loc}. Major hospital wing damaged and occupants trapped."
        ]
    },
    "Cyclone": {
        "LOW": [
            "Breezy winds and light drizzle observed along {loc}. Coastal warnings hoisted as precaution.",
            "Squally winds gusting up to 45 km/h near {loc}. Small tree branches fallen, power intact.",
            "Approaching depression bringing persistent wind gusts to {loc}. Fishing boats safely docked.",
            "Overcast skies with breezy coastal gusts at {loc}. Light signboards vibrating."
        ],
        "MEDIUM": [
            "Strong gale force winds tearing down advertising banners and small trees across {loc}.",
            "Heavy squalls of 75 km/h ripping tin roofing sheets and scattering debris in {loc}.",
            "Severe storm gusts causing power outages and tree blockages along secondary roads in {loc}.",
            "Tropical storm winds snapping tree branches and damaging traffic signals around {loc}."
        ],
        "HIGH": [
            "Severe cyclone making landfall near {loc}. Wind speeds exceeding 120 km/h uprooting massive banyan trees.",
            "Violent storm winds blowing off metal roofs, collapsing telecom poles and cutting main electrical grid at {loc}.",
            "Intense cyclonic storm surge and torrential rain battering {loc}. Roadways blocked by fallen trees.",
            "Fierce hurricane-force gusts tearing down lampposts and shattering glass facades across {loc}."
        ],
        "CRITICAL": [
            "Very severe super cyclone eye wall passing directly over {loc}. Extreme wind gusts above 170 km/h demolishing tin structures.",
            "Catastrophic cyclonic onslaught at {loc}. Massive coastal surge combined with destructive winds flattening weak structures.",
            "Extreme cyclone destroys transmission towers and tears roofs off shelters in {loc}. Complete communication blackout.",
            "Unprecedented cyclone disaster in {loc}. Widespread destruction of coastal settlements with critical flood surge."
        ]
    },
    "Wildfire": {
        "LOW": [
            "Small brush fire burning dry grass near highway outskirts of {loc}. Smoke visible from distance.",
            "Localized trash and dry leaves fire under control near open field at {loc}.",
            "Minor roadside vegetation flame noticed by patrol near {loc}. Spreading slowly across gravel.",
            "Patch of dry scrub catching fire near {loc}. No structures nearby, smoke dissipating."
        ],
        "MEDIUM": [
            "Scrubland fire expanding toward boundary fences of {loc}. Smoke causing visibility issues on bypass.",
            "Fast-moving grass fire burning across 3 acres near {loc}. Fire tenders deploying water lines.",
            "Vegetation fire fueled by dry heat threatening agricultural storage sheds near {loc}.",
            "Flames spreading across dry undergrowth near the perimeter of {loc}. Firefighters working containment."
        ],
        "HIGH": [
            "Intense forest blaze advancing rapidly toward residential fringe of {loc}. Dense choking smoke plume.",
            "Uncontained wildfire engulfs timber yard and surrounding pine trees adjacent to {loc}.",
            "Aggressive hill fire spreading down slopes toward {loc}. Precautionary evacuation ordered for edge homes.",
            "Raging brush fire jumping containment lines due to erratic winds near {loc}. Multiple outbuildings ablaze."
        ],
        "CRITICAL": [
            "Catastrophic wildland fire crowning through tree canopy and directly engulfing houses in {loc}.",
            "Extreme wildfire perimeter breaches {loc}. Multiple residences engulfed, residents fleeing through thick black smoke.",
            "Uncontrollable firestorm sweeping through forested valley into {loc}. Firefighters forced to retreat to defend shelter.",
            "Massive wildfire disaster incinerates outskirts of {loc}. Explosive burning rate with major property destruction."
        ]
    },
    "Landslide": {
        "LOW": [
            "Minor mudslip loosened gravel onto road shoulder at {loc}. Single lane partially restricted.",
            "Small rockfall of loose pebbles and dirt on slope above {loc}. Warning cones placed.",
            "Trickle of silt and wet soil sliding down embankment at {loc}. Retaining wall intact.",
            "Small debris slip along hillside ditch near {loc}. Earthmoving machinery clearing shoulder."
        ],
        "MEDIUM": [
            "Mud and small boulders sliding across main access road at {loc}. Road blocked for vehicular traffic.",
            "Hillside slope failure deposits several cubic meters of mud onto service lane near {loc}.",
            "Significant earth movement cracks drainage channel and blocks driveway at {loc}.",
            "Localized slope instability brings down trees and dirt onto secondary bypass at {loc}."
        ],
        "HIGH": [
            "Major slope collapse dumps tons of rocks and wet earth onto two houses in {loc}.",
            "Massive landslide severs arterial mountain highway near {loc}. Bus and cars stranded between slips.",
            "Heavy rain triggers large mudslide crashing through retaining wall into community center at {loc}.",
            "Severe hill slip buries lower floor of apartment complex near hillside at {loc}."
        ],
        "CRITICAL": [
            "Catastrophic mountain slide buries an entire hamlet in {loc}. Multiple families missing under deep mud.",
            "Massive slope detachment cascades down gorge into {loc}. Dozens of homes obliterated under debris.",
            "Devastating multi-tier landslide blocks river and submerges lower valley settlement in {loc}.",
            "Huge rock avalanche crushes settlement along base of cliff at {loc}. Heavy earth excavation urgent."
        ]
    },
    "Industrial Accident": {
        "LOW": [
            "Minor solvent spill inside warehouse loading dock at {loc}. Contained with absorbent granules.",
            "Small electrical short circuit in manufacturing unit at {loc}. Fire extinguished promptly, no injuries.",
            "Pungent odor reported near effluent treatment tank in {loc}. Maintenance team investigating valve.",
            "Minor oil leakage from generator room at {loc}. Contained within secondary barrier."
        ],
        "MEDIUM": [
            "Chemical vapor release reported from storage vat at {loc}. Workers evacuated from plant premises.",
            "Boiler overpressure causes steam explosion and localized fire at factory in {loc}.",
            "Toxic gas cylinder leakage at cold storage facility in {loc}. Street cordoned off within 100 meters.",
            "Flammable solvent drum fire at paint manufacturing unit in {loc}. Two fire engines deployed."
        ],
        "HIGH": [
            "Severe chemical reactor explosion at industrial plant in {loc}. High-pressure toxic plume spreading east.",
            "Major chlorine gas leak from chemical synthesis plant at {loc}. Surrounding neighborhoods experiencing breathing issues.",
            "High-intensity fuel storage tank blaze raging at refinery terminal in {loc}. Foaming units deployed.",
            "Hazardous material pipeline rupture causes large fireball and acid spill in {loc}."
        ],
        "CRITICAL": [
            "Catastrophic chemical plant detonation in {loc}. Massive shockwave shatters windows for 2 km, toxic cloud engulfs city.",
            "Lethal cyanide/ammonia gas cloud escaping from ruptured storage vessel at {loc}. Mass emergency evacuation mandated.",
            "Major refinery explosion triggers cascading tank farm blazes in {loc}. Severe casualties and toxic fallout.",
            "Extreme industrial catastrophe in {loc}. Lethal gas corridor spreading through densely populated civilian sector."
        ]
    },
    "Building Collapse": {
        "LOW": [
            "Old balcony parapet plaster fell onto sidewalk in {loc}. Area cordoned off with caution tape.",
            "Ceiling plaster dislodged in aging municipal school classroom at {loc}. No students hurt.",
            "External sunshade collapsed over alleyway in {loc}. Debris cleared by sanitation team.",
            "Staircase railing gave way in dilapidated residential building at {loc}. Notice served to owner."
        ],
        "MEDIUM": [
            "Partial floor collapse in unoccupied abandoned structure at {loc}. Structural engineers inspecting adjoining walls.",
            "Commercial canopy and portico caved in during renovation work at {loc}. One worker suffered minor sprain.",
            "Cracks widen in three-story building in {loc}; residents evacuating voluntarily as walls groan.",
            "Roof collapse in old warehouse shed at {loc}. Minor damage to stored dry goods."
        ],
        "HIGH": [
            "Two-story residential wing collapses suddenly in {loc}. Rescuers searching for three unaccounted occupants.",
            "Major structural failure causes rear section of commercial shopping complex to cave in at {loc}.",
            "Four-story tenement building suffers column failure in {loc}. Structure leaning dangerously with partial collapse.",
            "Heavy roof slab of industrial godown collapses onto workers during shift change in {loc}."
        ],
        "CRITICAL": [
            "Catastrophic collapse of 6-story multi-family apartment building in {loc}. Massive pile of rubble with scores trapped.",
            "Multi-story commercial complex pancaked completely into basement in {loc}. Search and rescue dogs dispatched.",
            "Devastating building collapse during peak hours at {loc}. Over 30 people trapped beneath concrete slabs.",
            "Total structural failure of aging residential tower in {loc}. Debris field crushing adjacent alleyways."
        ]
    }
}


def generate_nlp_dataset(total_samples: int = 1400, seed: int = 42) -> pd.DataFrame:
    """
    Generate synthetic disaster descriptions dataset for NLP classification.
    Produces balanced representation across all 7 disaster types and 4 severities.
    """
    random.seed(seed)
    np.random.seed(seed)

    records = []
    seen_descriptions = set()

    samples_per_combo = total_samples // (len(DISASTER_TYPES) * len(SEVERITY_LEVELS))

    for dtype in DISASTER_TYPES:
        for sev in SEVERITY_LEVELS:
            templates = NLP_TEMPLATES[dtype][sev]
            count = 0
            attempts = 0

            while count < samples_per_combo and attempts < samples_per_combo * 10:
                attempts += 1
                loc = random.choice(LOCATION_CONTEXTS)
                tmpl = random.choice(templates)
                desc = tmpl.format(loc=loc)

                # Add minor realistic lexical variations
                prefix = random.choice([
                    "", "Urgent: ", "Alert: ", "Emergency: ", "Citizen report: ",
                    "Control room dispatch: ", "Field observation: ", "SOS report: "
                ])
                full_desc = f"{prefix}{desc}".strip()

                if full_desc not in seen_descriptions:
                    seen_descriptions.add(full_desc)
                    records.append({
                        "description": full_desc,
                        "disaster_type": dtype,
                        "severity": sev,
                        "location_context": loc,
                        "synthetic_data": True
                    })
                    count += 1

    df = pd.DataFrame(records)
    # Shuffle dataset reproducibly
    df = df.sample(frac=1.0, random_state=seed).reset_index(drop=True)
    return df


def generate_risk_dataset(total_samples: int = 2800, seed: int = 42) -> pd.DataFrame:
    """
    Generate synthetic environmental and infrastructure risk dataset.
    Physics-grounded simulated distributions for risk prediction.
    """
    random.seed(seed)
    np.random.seed(seed)

    records = []
    samples_per_type = total_samples // len(DISASTER_TYPES)

    for dtype in DISASTER_TYPES:
        for _ in range(samples_per_type):
            # Base variables with domain-specific distributions
            if dtype == "Flood":
                rainfall = np.random.uniform(40.0, 380.0)
                water_level = np.random.uniform(0.5, 6.0)
                wind_speed = np.random.uniform(10.0, 60.0)
                eq_mag = 0.0
            elif dtype == "Cyclone":
                rainfall = np.random.uniform(60.0, 320.0)
                water_level = np.random.uniform(0.2, 4.5)
                wind_speed = np.random.uniform(65.0, 240.0)
                eq_mag = 0.0
            elif dtype == "Earthquake":
                rainfall = np.random.uniform(0.0, 25.0)
                water_level = 0.0
                wind_speed = np.random.uniform(5.0, 35.0)
                eq_mag = np.random.uniform(2.8, 8.2)
            elif dtype == "Wildfire":
                rainfall = np.random.uniform(0.0, 10.0)
                water_level = 0.0
                wind_speed = np.random.uniform(25.0, 95.0)
                eq_mag = 0.0
            elif dtype == "Landslide":
                rainfall = np.random.uniform(70.0, 350.0)
                water_level = np.random.uniform(0.0, 2.0)
                wind_speed = np.random.uniform(10.0, 50.0)
                eq_mag = np.random.choice([0.0, 0.0, 0.0, np.random.uniform(3.0, 5.5)])
            elif dtype == "Industrial Accident":
                rainfall = np.random.uniform(0.0, 40.0)
                water_level = 0.0
                wind_speed = np.random.uniform(5.0, 45.0)
                eq_mag = 0.0
            elif dtype == "Building Collapse":
                rainfall = np.random.uniform(0.0, 80.0)
                water_level = np.random.uniform(0.0, 1.5)
                wind_speed = np.random.uniform(5.0, 45.0)
                eq_mag = np.random.choice([0.0, 0.0, np.random.uniform(2.5, 4.8)])

            # Contextual socio-infrastructure variables
            pop_density = int(np.random.uniform(800, 35000))  # people per km^2
            vulnerability_idx = round(np.random.uniform(0.10, 0.98), 3)  # 0 to 1
            hist_frequency = int(np.random.poisson(lam=4))  # incidents in past 5 years

            # Calculate deterministic synthetic risk score (0 to 100)
            score = 0.0

            # Hazard intensity component (up to 40 pts)
            if dtype == "Flood":
                hazard_score = (rainfall / 380.0) * 20.0 + (water_level / 6.0) * 20.0
            elif dtype == "Cyclone":
                hazard_score = (wind_speed / 240.0) * 25.0 + (rainfall / 320.0) * 15.0
            elif dtype == "Earthquake":
                hazard_score = max(0.0, (eq_mag - 2.5) / 5.7) * 40.0
            elif dtype == "Wildfire":
                hazard_score = (wind_speed / 95.0) * 25.0 + (1.0 - (rainfall / 10.0)) * 15.0
            elif dtype == "Landslide":
                hazard_score = (rainfall / 350.0) * 30.0 + (eq_mag / 8.0) * 10.0
            elif dtype == "Industrial Accident":
                hazard_score = np.random.uniform(15.0, 38.0)
            elif dtype == "Building Collapse":
                hazard_score = (vulnerability_idx * 30.0) + (eq_mag / 8.0) * 10.0

            # Vulnerability component (up to 30 pts)
            vuln_score = vulnerability_idx * 30.0

            # Population density component (up to 20 pts)
            pop_score = (pop_density / 35000.0) * 20.0

            # Historical frequency component (up to 10 pts)
            freq_score = min(10.0, (hist_frequency / 10.0) * 10.0)

            total_score = hazard_score + vuln_score + pop_score + freq_score

            # Classify into discrete risk tiers
            if total_score < 30.0:
                risk_level = "LOW"
            elif total_score < 55.0:
                risk_level = "MEDIUM"
            elif total_score < 75.0:
                risk_level = "HIGH"
            else:
                risk_level = "CRITICAL"

            records.append({
                "rainfall_mm": round(float(rainfall), 2),
                "water_level_m": round(float(water_level), 2),
                "wind_speed_kmh": round(float(wind_speed), 2),
                "earthquake_magnitude": round(float(eq_mag), 2),
                "population_density": int(pop_density),
                "vulnerability_index": round(float(vulnerability_idx), 3),
                "historical_frequency": int(hist_frequency),
                "disaster_type": dtype,
                "risk_level": risk_level,
                "synthetic_data": True
            })

    df = pd.DataFrame(records)
    # Deduplicate if any exact identical rows exist
    df = df.drop_duplicates().reset_index(drop=True)
    # Shuffle reproducibly
    df = df.sample(frac=1.0, random_state=seed).reset_index(drop=True)
    return df


def validate_dataset(df: pd.DataFrame, dataset_name: str, required_cols: List[str]) -> bool:
    """
    Validate synthetic dataset compliance with schema, missingness, and distribution.
    """
    print(f"\n--- Validating {dataset_name} ---")
    print(f"Row count: {len(df)}")
    print(f"Columns: {list(df.columns)}")

    # 1. Missing columns
    missing_cols = [c for c in required_cols if c not in df.columns]
    if missing_cols:
        raise ValueError(f"Validation FAILED: Missing columns in {dataset_name}: {missing_cols}")

    # 2. Missing values
    null_counts = df.isnull().sum()
    total_nulls = null_counts.sum()
    if total_nulls > 0:
        raise ValueError(f"Validation FAILED: {dataset_name} contains null values:\n{null_counts}")
    print("Null check: PASSED (0 missing values)")

    # 3. Duplicate check
    duplicate_count = df.duplicated().sum()
    if duplicate_count > 0:
        raise ValueError(f"Validation FAILED: {dataset_name} contains {duplicate_count} duplicate rows!")
    print("Duplicate check: PASSED (0 duplicate rows)")

    # 4. Disaster type coverage
    types_found = set(df["disaster_type"].unique())
    expected_types = set(DISASTER_TYPES)
    if types_found != expected_types:
        raise ValueError(f"Validation FAILED: Disaster types mismatch. Found: {types_found}")
    print(f"Disaster types coverage: PASSED (all {len(expected_types)} types represented)")

    # 5. Synthetic flag check
    if not (df["synthetic_data"] == True).all():
        raise ValueError("Validation FAILED: Not all rows marked synthetic_data=True")
    print("Synthetic data indicator: PASSED (100% labelled synthetic)")

    return True


def save_and_report(nlp_df: pd.DataFrame, risk_df: pd.DataFrame) -> Tuple[Path, Path]:
    """
    Save generated datasets to CSV files and print generation summary.
    """
    nlp_path = DATASETS_DIR / "disaster_nlp_dataset.csv"
    risk_path = DATASETS_DIR / "disaster_risk_dataset.csv"

    nlp_df.to_csv(nlp_path, index=False)
    risk_df.to_csv(risk_path, index=False)

    print("\n" + "=" * 65)
    print("RESCUENET SYNTHETIC DATASET GENERATION COMPLETE")
    print("=" * 65)
    print(f"1. NLP Dataset:  {nlp_path} ({len(nlp_df)} rows, {len(nlp_df.columns)} columns)")
    print(f"   Severity Distribution:\n{nlp_df['severity'].value_counts().to_string()}")
    print(f"\n   Disaster Type Distribution:\n{nlp_df['disaster_type'].value_counts().to_string()}")

    print(f"\n2. Risk Dataset: {risk_path} ({len(risk_df)} rows, {len(risk_df.columns)} columns)")
    print(f"   Risk Level Distribution:\n{risk_df['risk_level'].value_counts().to_string()}")
    print(f"\n   Disaster Type Distribution:\n{risk_df['disaster_type'].value_counts().to_string()}")
    print("=" * 65)

    return nlp_path, risk_path


def main():
    """
    Main entrypoint for dataset generation.
    """
    print("Generating RescueNet synthetic disaster datasets...")
    SEED = 42

    # Generate NLP dataset
    nlp_df = generate_nlp_dataset(total_samples=1400, seed=SEED)
    validate_dataset(
        nlp_df,
        "disaster_nlp_dataset.csv",
        ["description", "disaster_type", "severity", "location_context", "synthetic_data"]
    )

    # Generate Risk dataset
    risk_df = generate_risk_dataset(total_samples=2800, seed=SEED)
    validate_dataset(
        risk_df,
        "disaster_risk_dataset.csv",
        [
            "rainfall_mm", "water_level_m", "wind_speed_kmh", "earthquake_magnitude",
            "population_density", "vulnerability_index", "historical_frequency",
            "disaster_type", "risk_level", "synthetic_data"
        ]
    )

    save_and_report(nlp_df, risk_df)


if __name__ == "__main__":
    main()
