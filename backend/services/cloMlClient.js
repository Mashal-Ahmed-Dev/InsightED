// // // services/cloMlClient.js
// const axios = require("axios");

// const ML_BASE_URL = process.env.CLO_ML_SERVICE_URL || "http://localhost:8000";

// /**
//  * Call the CLO ML microservice for a single CLO prediction.
//  *
//  * @param {Object} params
//  * @param {Object} params.features - Feature object expected by FastAPI
//  * @param {string} params.studentId - Student identifier (string)
//  * @param {string} params.courseId  - Course identifier (string)
//  * @param {string} params.cloCode   - CLO code, e.g. "CLO-1"
//  *
//  * @returns {Promise<{
//  *   prediction: boolean | null,
//  *   probability: number | null,
//  *   riskLevel: string | null,
//  *   recommendation: string | null,
//  *   explanation: {
//  *     reasoningText: string | null,
//  *     topContributions: Array<{
//  *       feature: string,
//  *       shapValue: number | null,
//  *       effectDescription: string | null
//  *     }>
//  *   } | null
//  * } | null>}
//  */
// async function predictCloRisk({ features, studentId, courseId, cloCode }) {
//   try {
//     const payload = {
//       features,
//       student_id: String(studentId),
//       course_id: String(courseId),
//       clo_id: cloCode,
//     };

//     const response = await axios.post(`${ML_BASE_URL}/predict`, payload, {
//       timeout: 5000,
//     });

//     const data = response.data || {};

//     // --- Core prediction values ---
//     const prediction =
//       typeof data.prediction === "boolean"
//         ? data.prediction
//         : data.prediction === 1 || data.prediction === "1";

//     const probability =
//       typeof data.probability === "number" ? data.probability : null;

//     const riskLevel = data.risk_level || data.riskLevel || null;

//     const recommendation = data.recommendation || null;

//     // --- SHAP / XAI explanation mapping ---
//     let explanation = null;

//     if (data.explanation) {
//       const exp = data.explanation;

//       const reasoningText = exp.reasoning_text || exp.reasoningText || null;

//       let topContributions = [];

//       // Preferred: contributions_sorted from FastAPI
//       if (
//         Array.isArray(exp.contributions_sorted) &&
//         exp.contributions_sorted.length > 0
//       ) {
//         topContributions = exp.contributions_sorted.map((c) => ({
//           feature: c.feature,
//           shapValue:
//             typeof c.shap_value === "number" ? c.shap_value : null,
//           effectDescription:
//             c.effect_description || c.effect || null,
//         }));
//       }
//       // Fallback: combine features[] + shap_values[]
//       else if (
//         Array.isArray(exp.features) &&
//         Array.isArray(exp.shap_values)
//       ) {
//         topContributions = exp.features.map((featureName, idx) => ({
//           feature: featureName,
//           shapValue:
//             typeof exp.shap_values[idx] === "number"
//               ? exp.shap_values[idx]
//               : null,
//           effectDescription: null, // UI can later infer direction based on shapValue sign
//         }));
//       }

//       explanation = {
//         reasoningText,
//         topContributions,
//       };
//     }

//     return {
//       prediction: prediction ?? null,
//       probability,
//       riskLevel,
//       recommendation,
//       explanation,
//     };
//   } catch (err) {
//     console.error(
//       "[CLO ML CLIENT] ML Service Error:",
//       err.response?.data || err.message
//     );
//     // Fallback: do not break CLO flow
//     return null;
//   }
// }

// module.exports = { predictCloRisk };
// backend/services/cloMlClient.js
const axios = require("axios");

const ML_BASE_URL = process.env.CLO_ML_SERVICE_URL || "http://localhost:8000";

/**
 * Call the CLO ML microservice for a single CLO prediction.
 *
 * @param {Object} params
 * @param {Object} params.features - Feature object expected by FastAPI
 * @param {string} params.studentId - Student identifier (string)
 * @param {string} params.courseId  - Course identifier (string)
 * @param {string} params.cloCode   - CLO code, e.g. "CLO-1"
 *
 * @returns {Promise<{
 *   prediction: boolean | null,
 *   probability: number | null,
 *   riskLevel: "low" | "medium" | "high" | "critical" | null,
 *   recommendation: string | null,
 *   explanation: {
 *     reasoningText: string | null,
 *     topContributions: Array<{
 *       feature: string,
 *       shapValue: number | null,
 *       effectDescription: string | null
 *     }>
 *   } | null
 * } | null>}
 */
async function predictCloRisk({ features, studentId, courseId, cloCode }) {
  try {
    const payload = {
      features,
      student_id: String(studentId),
      course_id: String(courseId),
      clo_id: cloCode,
    };

    const response = await axios.post(`${ML_BASE_URL}/predict`, payload, {
      timeout: 30000, // 30 seconds - increased to allow time for SHAP explanation computation
    });

    const data = response.data || {};

    // --- Core prediction values ---
    let prediction = null;
    if (typeof data.prediction === "boolean") {
      prediction = data.prediction;
    } else if (typeof data.prediction === "number") {
      prediction = data.prediction === 1;
    } else if (typeof data.prediction === "string") {
      prediction = data.prediction === "1" || data.prediction.toLowerCase() === "true";
    }

    const probability =
      typeof data.probability === "number" ? data.probability : null;

    const riskLevelRaw = data.risk_level || data.riskLevel || null;
    const riskLevel =
      typeof riskLevelRaw === "string" ? riskLevelRaw.toLowerCase() : null;

    const recommendation = data.recommendation || null;

    // --- SHAP / XAI explanation mapping (normalized to Option A) ---
    let explanation = null;

    if (data.explanation) {
      const exp = data.explanation;

      const reasoningText = exp.reasoning_text || exp.reasoningText || null;

      let topContributions = [];

      // Preferred: contributions_sorted (already feature-wise)
      if (Array.isArray(exp.contributions_sorted) && exp.contributions_sorted.length > 0) {
        topContributions = exp.contributions_sorted.map((c) => ({
          feature: c.feature,
          shapValue:
            typeof c.shap_value === "number" ? c.shap_value : null,
          effectDescription:
            c.effect_description || c.effect || null,
        }));
      }
      // Fallback: features[] + shap_values[]
      else if (Array.isArray(exp.features) && Array.isArray(exp.shap_values)) {
        topContributions = exp.features.map((featureName, idx) => ({
          feature: featureName,
          shapValue:
            typeof exp.shap_values[idx] === "number"
              ? exp.shap_values[idx]
              : null,
          effectDescription: null,
        }));
      }

      explanation = {
        reasoningText,
        topContributions,
      };
    }

    // Normalized object for Node + Mongo + UI
    return {
      prediction,
      probability,
      riskLevel,
      recommendation,
      explanation,
    };
  } catch (err) {
    console.error(
      "[CLO ML CLIENT] ML Service Error:",
      err.response?.data || err.message
    );
    // Fallback — do not break CLO flow
    return null;
  }
}

module.exports = { predictCloRisk };
