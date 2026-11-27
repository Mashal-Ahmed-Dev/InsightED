# feature_builder.py

from typing import List, Dict
import math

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
    elif part == "Lab":
        return LAB_ASSESSMENT_WEIGHTS.get(name, 0.0)
    return 0.0


def build_early_clo_features(
    attendance_pct: float,
    part: str,
    mapped_assessment_names: List[str],
    completed_assessments: List[Dict],
) -> Dict[str, float]:
    """
    Build early-prediction features for one (student, course, CLO).

    mapped_assessment_names: full list of assessment names mapped to this CLO
        e.g. ["Quiz1", "Final"]

    completed_assessments: list of dicts, only for assessments with marks so far:
        [
          {"name": "Quiz1", "score": 8, "total": 10},
          # Final is NOT here yet
        ]
    """
    # 1) total weight over ALL mapped assessments
    total_weight = 0.0
    for name in mapped_assessment_names:
        total_weight += get_assessment_weight(part, name)

    # avoid division by zero
    if total_weight <= 0:
        total_weight = 1.0

    # 2) completed assessments stats
    pcts = []
    weighted_sum_over_total = 0.0
    known_weight = 0.0

    for a in completed_assessments:
        name = a["name"]
        score = float(a["score"])
        tot = float(a["total"])
        if tot <= 0:
            continue

        pct = (score / tot) * 100.0
        w = get_assessment_weight(part, name)

        pcts.append(pct)
        known_weight += w
        # contribution relative to total weight (missing assessments imply missing weight)
        weighted_sum_over_total += pct * w

    if pcts:
        completed_avg_pct = sum(pcts) / len(pcts)
        completed_min_pct = min(pcts)
        completed_max_pct = max(pcts)
    else:
        completed_avg_pct = 0.0
        completed_min_pct = 0.0
        completed_max_pct = 0.0

    completed_weighted_pct_over_total = weighted_sum_over_total / total_weight

    # 3) coverage ratio = how much of CLO weight we have seen so far
    coverage_ratio = known_weight / total_weight
    coverage_ratio = max(0.0, min(coverage_ratio, 1.0))  # clamp 0–1

    features = {
        "attendance_pct": float(attendance_pct),
        "num_mapped_assessments": float(len(mapped_assessment_names)),
        "num_completed_assessments": float(len(pcts)),
        "coverage_ratio": float(coverage_ratio),
        "completed_avg_pct": float(completed_avg_pct),
        "completed_min_pct": float(completed_min_pct),
        "completed_max_pct": float(completed_max_pct),
        "completed_weighted_pct_over_total": float(completed_weighted_pct_over_total),
    }
    return features
