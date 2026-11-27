const mongoose = require("mongoose");
const CloScore = require("../models/CloScore");

exports.getCourseCloScores = async (req, res) => {
    try {
        const { courseId } = req.params;

        if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
            return res.status(400).json({
                ok: false,
                message: "Invalid or missing courseId",
            });
        }

        // Fetch scores
        const docs = await CloScore.find({ courseId })
            .select("studentId courseId cloScores")
            .lean();

        const rows = [];
        for (const doc of docs) {
            const studentId = doc.studentId;
            const cId = doc.courseId;

            for (const item of doc.cloScores || []) {
                rows.push({
                    studentId,
                    courseId: cId,
                    cloId: item.cloId,
                    cloCode: item.cloCode,
                    part: item.part,
                    score:
                        typeof item.score === "number" && Number.isFinite(item.score)
                            ? item.score
                            : null,
                });
            }
        }

        return res.json({ ok: true, data: rows });
    } catch (err) {
        console.error("getCourseCloScores error:", err);
        return res.status(500).json({
            ok: false,
            message: "Server error fetching CLO scores",
        });
    }
};
