// backend/controllers/mlAdminController.js
const mlAdminService = require("../services/mlAdminService");

function handleError(res, err, defaultMessage = "Internal server error") {
  console.error("[ML ADMIN] Controller error:", err);

  const statusCode = err.statusCode || 500;
  const payload = {
    ok: false,
    message: err.message || defaultMessage,
  };

  if (err.details) {
    payload.details = err.details;
  }

  return res.status(statusCode).json(payload);
}

exports.getUploadDir = () => mlAdminService.getUploadDir();

exports.getModelInfo = async (req, res) => {
  try {
    const data = await mlAdminService.fetchModelInfo();
    return res.json(data);
  } catch (err) {
    return handleError(res, err, "Failed to fetch model info");
  }
};

exports.getModelVersions = async (req, res) => {
  try {
    const data = await mlAdminService.fetchModelVersions();
    return res.json(data);
  } catch (err) {
    return handleError(res, err, "Failed to fetch model versions");
  }
};

exports.switchModelVersion = async (req, res) => {
  try {
    const { versionId } = req.body;
    if (!versionId) {
      return res
        .status(400)
        .json({ ok: false, message: "versionId is required" });
    }

    const data = await mlAdminService.switchModelVersion(versionId);
    return res.json(data);
  } catch (err) {
    return handleError(res, err, "Failed to switch model version");
  }
};

exports.reloadModel = async (req, res) => {
  try {
    const data = await mlAdminService.reloadModel();
    return res.json(data);
  } catch (err) {
    return handleError(res, err, "Failed to reload model");
  }
};

exports.previewTrainingCsv = async (req, res) => {
  try {
    const mode = req.query.mode || "existing";
    const data = await mlAdminService.previewTrainingCsv(mode);
    return res.json(data);
  } catch (err) {
    return handleError(res, err, "Failed to preview training CSV");
  }
};

exports.retrainModel = async (req, res) => {
  try {
    const mode = req.body.mode || "existing";
    const uploadedTempFilePath = req.file ? req.file.path : null;

    const result = await mlAdminService.retrainModel(mode, uploadedTempFilePath);

    const status = result.ok ? 200 : 500;
    return res.status(status).json(result);
  } catch (err) {
    return handleError(res, err, "Failed to start training");
  }
};
