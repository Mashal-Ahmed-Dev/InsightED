// backend/services/interventionService.js

/* ------------------------------------------------------------------
   Mapping of ML SHAP features → issue tags
------------------------------------------------------------------ */
const FEATURE_ISSUE_MAP = {
  attendance_pct: "attendance_issue",
  weighted_mapped_pct: "low_performance",
  avg_mapped_pct: "low_performance",
  min_mapped_pct: "low_performance",
  max_mapped_pct: "low_performance",
  coverage_ratio: "low_coverage",
  num_completed_assessments: "missing_work",
  num_mapped_assessments: "low_coverage",
};

/* ------------------------------------------------------------------
   Intervention policy
------------------------------------------------------------------ */
const INTERVENTION_POLICY = {
  critical: {
    attendance_issue: [
      "Immediate meeting with instructor required.",
      "Involve academic advisor for attendance intervention.",
      "Provide weekly attendance tracking and follow-up.",
    ],
    low_performance: [
      "Assign mandatory tutoring hours.",
      "Provide personalized study plan and practice set.",
      "Schedule weekly performance check-ins.",
    ],
    missing_work: [
      "Create urgent missing-work completion plan.",
      "Notify student support center for follow-up.",
    ],
    low_coverage: [
      "Provide structured roadmap for pending assessments.",
      "Enable extended deadline support if policy allows.",
    ],
  },
  high: {
    attendance_issue: [
      "Schedule 1-on-1 meeting to discuss attendance.",
      "Share attendance summary and improvement guide.",
    ],
    low_performance: [
      "Assign tutoring sessions focusing on weak topics.",
      "Provide extra practice questions with solutions.",
    ],
    missing_work: [
      "List all incomplete assessments clearly.",
      "Offer guided support to complete assessments.",
    ],
    low_coverage: [
      "Share plan for upcoming assessments & CLO weightage.",
      "Encourage participation in revision sessions.",
    ],
  },
  medium: {
    attendance_issue: [
      "Send reminders about importance of attendance.",
      "Invite to optional revision classes.",
    ],
    low_performance: [
      "Recommend peer study group.",
      "Provide additional reading/videos.",
    ],
    missing_work: [
      "Show checklist of incomplete tasks.",
    ],
    low_coverage: [
      "Highlight upcoming assessments with weightage.",
    ],
  },
  low: {
    low_performance: [
      "Provide optional extra practice material.",
    ],
  },
};

/* ------------------------------------------------------------------
   Build interventions based on SHAP
------------------------------------------------------------------ */
function buildInterventionPlanForClo({ cloCode, riskLevel, mlPrediction }) {
  if (!mlPrediction || !riskLevel || !mlPrediction.explanation) {
    return null;
  }

  const explanation = mlPrediction.explanation;
  const contributions = explanation.topContributions || [];

  // take only negative SHAP contributors (they hurt the outcome)
  const negative = contributions
    .filter((c) => typeof c.shapValue === "number" && c.shapValue < 0)
    .sort((a, b) => a.shapValue - b.shapValue) // most negative first
    .slice(0, 3);

  const issueTags = new Set();

  for (const c of negative) {
    const tag = FEATURE_ISSUE_MAP[c.feature];
    if (tag) issueTags.add(tag);
  }

  if (issueTags.size === 0) return null;

  const final = [];
  const rules = INTERVENTION_POLICY[riskLevel] || {};

  for (const tag of issueTags) {
    const actions = rules[tag];
    if (actions && actions.length) {
      final.push({
        issueTag: tag,
        actions,
      });
    }
  }

  return final.length ? final : null;
}

module.exports = {
  buildInterventionPlanForClo,
};
