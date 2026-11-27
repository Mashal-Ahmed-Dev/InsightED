const express = require("express");
const router = express.Router();
const cloCtrl = require("../controllers/cloController");
const { requireAuth, verifyAdmin } = require("../middleware/auth");

// GET /api/courses/:courseId/clos - require auth
router.get("/courses/:courseId/clos", requireAuth, cloCtrl.getClos);

// POST /api/courses/:courseId/clos - require admin
router.post("/courses/:courseId/clos", requireAuth, verifyAdmin, cloCtrl.createClo);

// PUT /api/courses/:courseId/clos/:cloId - require admin
router.put("/courses/:courseId/clos/:cloId", requireAuth, verifyAdmin, cloCtrl.updateClo);

// DELETE /api/courses/:courseId/clos/:cloId - require admin
router.delete("/courses/:courseId/clos/:cloId", requireAuth, verifyAdmin, cloCtrl.deleteClo);

module.exports = router;
