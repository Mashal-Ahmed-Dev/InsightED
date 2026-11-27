/**
 * WeightCalculator utility for calculating assessment weights based on course part and assessment name.
 * Also calculates credit hour ratios for theory and lab parts.
 */

const theoryAssessmentWeights = {
  Quiz1: 0.0375,
  Quiz2: 0.0375,
  Quiz3: 0.0375,
  Quiz4: 0.0375,
  Assignment1: 0.025,
  Assignment2: 0.025,
  Assignment3: 0.025,
  Assignment4: 0.025,
  Midterm: 0.25,
  Final: 0.50,
};

const labAssessmentWeights = {
  LabAssignment1: 0.0625,
  LabAssignment2: 0.0625,
  LabAssignment3: 0.0625,
  LabAssignment4: 0.0625,
  LabMidterm: 0.25,
  LabFinal: 0.50,
};

/**
 * Get weight for an assessment component by part and assessmentName.
 * @param {string} part - "Theory" or "Lab"
 * @param {string} assessmentName - Assessment name, e.g., "Quiz1", "Midterm", "LabFinal"
 * @returns {number} Weight in percentage (0 if not found)
 */
function getAssessmentWeight(part, assessmentName) {
  if (part === "Theory") {
    return theoryAssessmentWeights[assessmentName] || 0;
  } else if (part === "Lab") {
    return labAssessmentWeights[assessmentName] || 0;
  }
  return 0;
}

/**
 * Calculate credit hour ratio for theory and lab parts.
 * @param {number} theoryCreditHours
 * @param {number} labCreditHours
 * @returns {{ theoryRatio: number, labRatio: number }} Ratios sum up to 1
 */
function getCreditHourRatios(theoryCreditHours, labCreditHours) {
  const total = theoryCreditHours + labCreditHours;
  if (total === 0) {
    return { theoryRatio: 0.5, labRatio: 0.5 }; // default if missing data
  }
  return {
    theoryRatio: theoryCreditHours / total,
    labRatio: labCreditHours / total,
  };
}

module.exports = {
  getAssessmentWeight,
  getCreditHourRatios,
};
