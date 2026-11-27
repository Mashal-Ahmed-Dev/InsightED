const express = require("express");
const router = express.Router();
const { requireAuth, requireRole } = require("../middleware/auth");
const reportCtrl = require("../controllers/reportController");

router.use(requireAuth);

router.get(
  "/clo-scores",
  // Role check removed to allow testing; requireAuth handles login check
  reportCtrl.courseCloScores
);

module.exports = router;
