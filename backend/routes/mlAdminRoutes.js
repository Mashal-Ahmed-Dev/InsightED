// backend/routes/mlAdminRoutes.js
const express = require("express");
const router = express.Router();
const multer = require("multer");

const mlAdminController = require("../controllers/mlAdminController");
const mlAdminService = require("../services/mlAdminService");

// Multer upload config using service's upload directory
const upload = multer({ dest: mlAdminService.getUploadDir() });

// Read-only info
router.get("/ml/model-info", mlAdminController.getModelInfo);
router.get("/ml/model-versions", mlAdminController.getModelVersions);
router.post("/ml/model-switch", mlAdminController.switchModelVersion);
router.post("/ml/model-reload", mlAdminController.reloadModel);

// CSV preview
router.get("/ml/training-csv-preview", mlAdminController.previewTrainingCsv);

// Retrain with modes: existing | upload | db
router.post(
  "/ml/model-retrain",
  upload.single("file"),
  mlAdminController.retrainModel
);

module.exports = router;
