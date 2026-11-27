import numpy as np
import pandas as pd


# You can tweak these
N_STUDENTS = 200
N_COURSES = 5
CLOS_PER_COURSE = 4
CLO_ACHIEVEMENT_THRESHOLD = 60.0  # same idea as before


def generate_synthetic_data():
    np.random.seed(42)  # for reproducibility

    student_ids = [f"S{str(i+1).zfill(3)}" for i in range(N_STUDENTS)]
    course_ids = [f"C{str(i+1).zfill(3)}" for i in range(N_COURSES)]
    clo_codes = [f"CLO-{i+1}" for i in range(CLOS_PER_COURSE)]

    rows = []

    # Give each student a "base ability"
    student_ability = {sid: np.random.normal(0, 1) for sid in student_ids}
    # Give each CLO a "difficulty"
    clo_difficulty = {clo: np.random.normal(0, 1) for clo in clo_codes}

    for course_id in course_ids:
        for student_id in student_ids:
            # Attendance per (student, course)
            attendance = np.clip(np.random.normal(80, 10), 40, 100)

            for clo_id in clo_codes:
                ability = student_ability[student_id]
                difficulty = clo_difficulty[clo_id]

                # How many assessments mapped to this CLO?
                num_assess = np.random.randint(2, 7)  # 2–6 assessments

                # Generate assessment percentages influenced by ability & difficulty
                assess_pcts = []
                # Simple synthetic weights: early small things + one big exam
                weights = []

                for j in range(num_assess):
                    # base around 65, adjusted by ability/difficulty and noise
                    base = 65 + 8 * ability - 6 * difficulty + np.random.normal(0, 8)
                    pct = np.clip(base, 0, 100)
                    assess_pcts.append(pct)

                    # Simple weight shape: a few small + maybe one big
                    if j == num_assess - 1:
                        w = 0.4  # like final
                    else:
                        w = 0.6 / (num_assess - 1)
                    weights.append(w)

                assess_pcts = np.array(assess_pcts)
                weights = np.array(weights)

                avg_mapped_pct = assess_pcts.mean()
                min_mapped_pct = assess_pcts.min()
                max_mapped_pct = assess_pcts.max()
                weighted_mapped_pct = float((assess_pcts * weights).sum())

                # Now define probability of achieving this CLO
                # Combine weighted score + attendance + some noise in a logistic way
                score_component = (weighted_mapped_pct - 60) / 10.0
                attendance_component = (attendance - 70) / 15.0
                noise = np.random.normal(0, 0.8)

                logit = score_component + 0.6 * attendance_component + noise
                prob_achieved = 1 / (1 + np.exp(-logit))

                clo_achieved = 1 if prob_achieved >= 0.5 else 0

                rows.append(
                    {
                        "student_id": student_id,
                        "course_id": course_id,
                        "clo_id": clo_id,
                        "attendance_pct": round(float(attendance), 2),
                        "num_mapped_assessments": int(num_assess),
                        "avg_mapped_pct": round(float(avg_mapped_pct), 2),
                        "min_mapped_pct": round(float(min_mapped_pct), 2),
                        "max_mapped_pct": round(float(max_mapped_pct), 2),
                        "weighted_mapped_pct": round(float(weighted_mapped_pct), 2),
                        "clo_achieved": clo_achieved,
                    }
                )

    df = pd.DataFrame(rows)
    return df


if __name__ == "__main__":
    df = generate_synthetic_data()
    print("Synthetic dataset shape:", df.shape)
    print(df.head())

    output_path = "ml_full_features_synth.csv"
    df.to_csv(output_path, index=False)
    print(f"Synthetic data written to {output_path}")
