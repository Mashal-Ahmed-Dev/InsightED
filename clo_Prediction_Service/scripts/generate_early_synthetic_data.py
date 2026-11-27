import numpy as np
import pandas as pd
from pathlib import Path

# ============================================================
#  Weight mappings (mirror of Node.js weightCalculator)
# ============================================================

THEORY_ASSESSMENT_WEIGHTS = {
    "Quiz1": 0.0375,
    "Quiz2": 0.0375,
    "Quiz3": 0.0375,
    "Quiz4": 0.0375,
    "Assignment1": 0.025,
    "Assignment2": 0.025,
    "Assignment3": 0.025,
    "Assignment4": 0.025,
    "Midterm": 0.25,
    "Final": 0.50,
}

LAB_ASSESSMENT_WEIGHTS = {
    "LabAssignment1": 0.0625,
    "LabAssignment2": 0.0625,
    "LabAssignment3": 0.0625,
    "LabAssignment4": 0.0625,
    "LabMidterm": 0.25,
    "LabFinal": 0.50,
}


def get_assessment_weight(part: str, name: str) -> float:
    if part == "Theory":
        return THEORY_ASSESSMENT_WEIGHTS.get(name, 0.0)
    if part == "Lab":
        return LAB_ASSESSMENT_WEIGHTS.get(name, 0.0)
    return 0.0


# ============================================================
#  Early-prediction feature builder (same logic for train + predict)
# ============================================================

def build_early_clo_features(
    attendance_pct: float,
    part: str,
    mapped_assessment_names: list[str],
    completed_assessments: list[dict],
) -> dict:
    """
    Build *early prediction* features for one (student, course, CLO).

    mapped_assessment_names: full list of assessment names mapped to this CLO
        e.g. ["Quiz1", "Assignment1", "Midterm", "Final"]

    completed_assessments: list of dicts, only for assessments with marks so far:
        [
          {"name": "Quiz1", "score": 8, "total": 10},
          {"name": "Assignment1", "score": 16, "total": 20},
          ...
        ]
    """
    # 1) Total weight of all mapped assessments
    total_weight = 0.0
    for name in mapped_assessment_names:
        total_weight += get_assessment_weight(part, name)

    if total_weight <= 0:
        total_weight = 1.0  # avoid division by zero

    # 2) Compute stats over completed assessments only
    pcts: list[float] = []
    weighted_sum_completed = 0.0
    completed_weight_sum = 0.0

    for a in completed_assessments:
        name = a["name"]
        score = float(a["score"])
        tot = float(a["total"])
        if tot <= 0:
            continue

        pct = (score / tot) * 100.0
        w = get_assessment_weight(part, name)

        pcts.append(pct)
        weighted_sum_completed += pct * w
        completed_weight_sum += w

    if pcts:
        avg_pct = sum(pcts) / len(pcts)
        min_pct = min(pcts)
        max_pct = max(pcts)
    else:
        avg_pct = 0.0
        min_pct = 0.0
        max_pct = 0.0

    # Same definition we used in predict_single_clo:
    # weighted_mapped_pct = sum( pct * w ) / sum(w over completed items)
    if completed_weight_sum > 0:
        weighted_pct = weighted_sum_completed / completed_weight_sum
    else:
        weighted_pct = 0.0

    # Coverage ratio: how much of the CLO's *weight* is known so far
    coverage_ratio = completed_weight_sum / total_weight
    coverage_ratio = max(0.0, min(coverage_ratio, 1.0))  # clamp to [0,1]

    features = {
        "attendance_pct": float(attendance_pct),
        "num_mapped_assessments": float(len(mapped_assessment_names)),
        "avg_mapped_pct": float(avg_pct),
        "min_mapped_pct": float(min_pct),
        "max_mapped_pct": float(max_pct),
        "weighted_mapped_pct": float(weighted_pct),
        # extra early-mode features (optional, but useful if you include in training)
        "num_completed_assessments": float(len(pcts)),
        "coverage_ratio": float(coverage_ratio),
    }
    return features


# ============================================================
#  Synthetic early dataset generator
# ============================================================

# You can tweak these numbers:
N_STUDENTS = 200
N_COURSES = 5
CLOS_PER_COURSE = 4
CLO_ACHIEVEMENT_THRESHOLD = 60.0  # final CLO score threshold


def get_default_theory_mapping() -> list[str]:
    """
    For simplicity, every CLO for Theory will use the same mapped assessments.
    You can adjust this pattern to match your real design.
    """
    return ["Quiz1", "Assignment1", "Midterm", "Final"]


def generate_early_synthetic_data() -> pd.DataFrame:
    np.random.seed(42)

    student_ids = [f"S{str(i+1).zfill(3)}" for i in range(N_STUDENTS)]
    course_ids = [f"C{str(i+1).zfill(3)}" for i in range(N_COURSES)]
    clo_codes = [f"CLO-{i+1}" for i in range(CLOS_PER_COURSE)]

    rows = []

    # Latent "ability" per student, and "difficulty" per CLO
    student_ability = {sid: np.random.normal(0, 1) for sid in student_ids}
    clo_difficulty = {clo: np.random.normal(0, 1) for clo in clo_codes}

    for course_id in course_ids:
        for student_id in student_ids:
            # Attendance per (student, course)
            attendance = np.clip(np.random.normal(80, 10), 40, 100)

            for clo_id in clo_codes:
                ability = student_ability[student_id]
                difficulty = clo_difficulty[clo_id]

                part = "Theory"  # you can extend later for Lab
                mapped_assessments = get_default_theory_mapping()

                # ---- 1) Simulate "true" underlying assessment percentages ----
                assess_pcts = []
                assess_names = mapped_assessments

                for name in assess_names:
                    # Base around 65, adjusted by ability/difficulty, plus noise
                    base = 65 + 8 * ability - 6 * difficulty + np.random.normal(0, 8)
                    pct = float(np.clip(base, 0, 100))
                    assess_pcts.append(pct)

                # ---- 2) Compute final CLO score using all assessments ----
                weights = [
                    get_assessment_weight(part, name) for name in assess_names
                ]
                total_w = sum(weights) if sum(weights) > 0 else 1.0
                final_clo_score = 0.0
                for pct, w in zip(assess_pcts, weights):
                    final_clo_score += pct * w
                final_clo_score = final_clo_score / total_w

                clo_achieved = 1 if final_clo_score >= CLO_ACHIEVEMENT_THRESHOLD else 0

                # ---- 3) Build multiple "early snapshots" for this CLO ----
                # For snapshot k, only the first k assessments are considered completed.
                for k in range(1, len(assess_names) + 1):
                    completed_names = assess_names[:k]
                    completed_pcts = assess_pcts[:k]

                    # Build completed_assessments list for feature builder
                    # We can pick any total; using 100 makes score = pct.
                    completed_assessments = []
                    for name, pct in zip(completed_names, completed_pcts):
                        completed_assessments.append(
                            {"name": name, "score": pct, "total": 100.0}
                        )

                    features = build_early_clo_features(
                        attendance_pct=float(attendance),
                        part=part,
                        mapped_assessment_names=assess_names,
                        completed_assessments=completed_assessments,
                    )

                    row = {
                        "student_id": student_id,
                        "course_id": course_id,
                        "clo_id": clo_id,
                        "snapshot_step": k,  # 1 = after first mapped assessment, etc.
                        "clo_achieved": int(clo_achieved),
                        "final_clo_score": round(float(final_clo_score), 2),
                    }
                    row.update(features)
                    rows.append(row)

    df = pd.DataFrame(rows)
    return df


# ============================================================
#  Main
# ============================================================

if __name__ == "__main__":
    df = generate_early_synthetic_data()
    print("Synthetic early-prediction dataset shape:", df.shape)
    print(df.head())

    base_dir = Path(__file__).resolve().parent.parent  # clo_Prediction_Service
    data_dir = base_dir / "data"
    data_dir.mkdir(parents=True, exist_ok=True)

    output_path = data_dir / "ml_full_features_early_synth.csv"
    df.to_csv(output_path, index=False)
    print(f"Synthetic early-prediction data written to: {output_path}")
