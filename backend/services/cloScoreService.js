const mongoose = require("mongoose");
const CourseClo = require("../models/CourseClo");
const AssessmentScore = require("../models/AssessmentScore");
const CloScore = require("../models/CloScore");
const { getAssessmentWeight } = require("../utils/weightCalculator");
const { predictCloRisk } = require("../services/cloMlClient");
const { computeAttendancePct } = require("../utils/attendanceHelper");

// NEW
const { buildInterventionPlanForClo } = require("../services/interventionService");

function roundTwo(num) {
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

function toObjectId(id) {
  if (!id) return null;
  if (id instanceof mongoose.Types.ObjectId) return id;
  return new mongoose.Types.ObjectId(id);
}

/**
 * Build EARLY-PREDICTION features for a single CLO.
 */
function buildEarlyMlFeaturesForClo(
  courseAssessments,
  studentAssessments,
  cloCode,
  part,
  attendancePct = 0
) {
  const mappedNameSet = new Set();

  // 1) Determine mapped assessments for this CLO in this course
  for (const a of courseAssessments) {
    const { assessmentName, part: aPart, cloIds } = a;
    if (!assessmentName || !Array.isArray(cloIds) || cloIds.length === 0) continue;
    if (aPart !== part) continue;

    const codeList = cloIds.map((c) => String(c));
    if (!codeList.includes(cloCode)) continue;

    const name = String(assessmentName).trim();
    const weight = getAssessmentWeight(part, name);
    if (!Number.isFinite(weight) || weight <= 0) continue;

    mappedNameSet.add(name);
  }

  const mappedAssessmentNames = Array.from(mappedNameSet);

  // 2) Compute total weight over all mapped assessments
  let totalWeight = 0;
  for (const name of mappedAssessmentNames) {
    const w = getAssessmentWeight(part, name);
    if (Number.isFinite(w) && w > 0) {
      totalWeight += w;
    }
  }
  if (totalWeight <= 0) totalWeight = 1;

  // 3) Completed assessments
  const pcts = [];
  let weightedSumCompleted = 0;
  let completedWeightSum = 0;

  for (const a of studentAssessments) {
    const { assessmentName, part: aPart, cloIds, score, totalMarks } = a;
    if (!assessmentName || !Array.isArray(cloIds) || cloIds.length === 0) continue;
    if (aPart !== part) continue;

    const codeList = cloIds.map((c) => String(c));
    if (!codeList.includes(cloCode)) continue;

    if (!Number.isFinite(score) || !Number.isFinite(totalMarks) || totalMarks <= 0) continue;

    const name = String(assessmentName).trim();
    const w = getAssessmentWeight(part, name);
    if (!Number.isFinite(w) || w <= 0) continue;

    const pct = (score / totalMarks) * 100;
    pcts.push(pct);
    weightedSumCompleted += pct * w;
    completedWeightSum += w;
  }

  let avgPct = 0,
    minPct = 0,
    maxPct = 0;

  if (pcts.length > 0) {
    const sum = pcts.reduce((acc, v) => acc + v, 0);
    avgPct = sum / pcts.length;
    minPct = Math.min(...pcts);
    maxPct = Math.max(...pcts);
  }

  let weightedPct = 0;
  if (completedWeightSum > 0) {
    weightedPct = weightedSumCompleted / completedWeightSum;
  }

  const numCompleted = pcts.length;
  const numMapped = mappedAssessmentNames.length;

  let coverageRatio = 0;
  if (totalWeight > 0) {
    coverageRatio = completedWeightSum / totalWeight;
  }
  if (!Number.isFinite(coverageRatio)) coverageRatio = 0;
  coverageRatio = Math.max(0, Math.min(coverageRatio, 1));

  return {
    attendance_pct: Number.isFinite(attendancePct) ? attendancePct : 0,
    num_mapped_assessments: numMapped,
    avg_mapped_pct: avgPct,
    min_mapped_pct: minPct,
    max_mapped_pct: maxPct,
    weighted_mapped_pct: weightedPct,
    num_completed_assessments: numCompleted,
    coverage_ratio: coverageRatio,
  };
}

async function recalculateCloScores(studentId, courseId) {
  const sid = toObjectId(studentId);
  const cid = toObjectId(courseId);

  if (!sid || !cid) {
    console.error("[CLO SERVICE] Invalid studentId or courseId", {
      studentId,
      courseId,
    });
    throw new Error("Invalid studentId or courseId");
  }

  try {
    const courseClo = await CourseClo.findOne({ courseId: cid }).lean();

    if (!courseClo) {
      console.warn("[CLO SERVICE] No CourseClo found:", String(cid));
      await CloScore.findOneAndUpdate(
        { studentId: sid, courseId: cid },
        { cloScores: [], updatedAt: new Date() },
        { upsert: true }
      );
      return [];
    }

    const cloMetaMap = {};

    (courseClo.theoryClos || []).forEach((c) => {
      if (!c || !c.cloId) return;
      cloMetaMap[c.cloId] = {
        cloCode: c.cloId,
        cloObjectId: c._id,
        description: c.description,
        bloom: c.bloom,
        graduateAttributes: c.graduateAttributes || [],
        part: "Theory",
      };
    });

    (courseClo.labClos || []).forEach((c) => {
      if (!c || !c.cloId) return;
      cloMetaMap[c.cloId] = {
        cloCode: c.cloId,
        cloObjectId: c._id,
        description: c.description,
        bloom: c.bloom,
        graduateAttributes: c.graduateAttributes || [],
        part: "Lab",
      };
    });

    const allCloCodes = Object.keys(cloMetaMap);

    // Assessments
    const studentAssessments = await AssessmentScore.find({
      studentId: sid,
      courseId: cid,
    }).lean();

    const courseAssessments = await AssessmentScore.find({
      courseId: cid,
    }).lean();

    // 🔹 REAL attendance
    const attendancePct = await computeAttendancePct(cid, sid);

    const cloAssessmentMap = {};
    allCloCodes.forEach((code) => (cloAssessmentMap[code] = []));

    // Collect CLO assessments
    for (const assessment of studentAssessments) {
      const { assessmentName, part, score, totalMarks, cloIds } = assessment;

      if (!Array.isArray(cloIds) || cloIds.length === 0) continue;

      const W = getAssessmentWeight(part, assessmentName);
      if (!Number.isFinite(W) || W <= 0) continue;

      if (!Number.isFinite(score) || !Number.isFinite(totalMarks) || totalMarks <= 0) continue;

      for (const code of cloIds) {
        const cloCode = String(code);
        const meta = cloMetaMap[cloCode];
        if (!meta) continue;
        if (meta.part !== part) continue;

        cloAssessmentMap[cloCode].push({
          obtainedMarks: score,
          totalMarks,
          weight: W,
        });
      }
    }

    const finalCloScores = [];

    // Loop each CLO
    for (const cloCode of allCloCodes) {
      const meta = cloMetaMap[cloCode];
      const entries = cloAssessmentMap[cloCode] || [];

      // CLO percentage calculation
      let cloPercent = 0;
      if (entries.length > 0) {
        let weightedSum = 0;
        let weightSum = 0;

        for (const e of entries) {
          const fraction = e.obtainedMarks / e.totalMarks;
          weightedSum += fraction * e.weight;
          weightSum += e.weight;
        }

        if (weightSum > 0) {
          cloPercent = (weightedSum / weightSum) * 100;
        }
      }

      const roundedScore = roundTwo(cloPercent);

      // ML Features
      const mlFeaturesForThisClo = buildEarlyMlFeaturesForClo(
        courseAssessments,
        studentAssessments,
        cloCode,
        meta.part,
        attendancePct
      );

      let mlPrediction = null;

      try {
        const mlResult = await predictCloRisk({
          features: mlFeaturesForThisClo,
          studentId: sid.toString(),
          courseId: cid.toString(),
          cloCode,
        });

        if (mlResult) {
          // Normalize SHAP explanation
          const explanation = mlResult.explanation
            ? {
                reasoningText:
                  mlResult.explanation.reasoning_text ||
                  mlResult.explanation.reasoningText ||
                  null,
                topContributions:
                  mlResult.explanation.top_contributions ||
                  mlResult.explanation.topContributions ||
                  [],
              }
            : null;

          // Build interventions
          const interventions =
            buildInterventionPlanForClo({
              cloCode,
              riskLevel: mlResult.risk_level || mlResult.riskLevel,
              mlPrediction: { ...mlResult, explanation },
            }) || [];

          mlPrediction = {
            prediction: mlResult.prediction,
            probability: mlResult.probability,
            riskLevel: mlResult.risk_level || mlResult.riskLevel,
            recommendation: mlResult.recommendation,
            explanation,
            interventions,
          };
        }
      } catch (err) {
        console.error(
          `[CLO SERVICE] ML prediction failed for CLO ${cloCode}:`,
          err.message
        );
      }

      finalCloScores.push({
        cloId: meta.cloObjectId ? String(meta.cloObjectId) : cloCode,
        cloCode,
        description: meta.description,
        bloom: meta.bloom,
        graduateAttributes: meta.graduateAttributes,
        part: meta.part,
        score: roundedScore,
        mlPrediction,
      });
    }

    await CloScore.findOneAndUpdate(
      { studentId: sid, courseId: cid },
      {
        cloScores: finalCloScores,
        updatedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return finalCloScores;
  } catch (err) {
    console.error("[CLO SERVICE] CLO recalculation failed:", err);
    throw err;
  }
}

module.exports = { recalculateCloScores };
