const applicationService = require("../services/applicationService");

async function createApplication(req, res, next) {
  try {
    const applications = await applicationService.createApplication(req.body);
    res.status(201).json({
      message:
        applications.length > 1
          ? `${applications.length} applications submitted successfully.`
          : "Application submitted successfully.",
      trackingId: applications[0].tracking_id,
      trackingIds: applications.map((a) => a.tracking_id),
      applications,
    });
  } catch (err) {
    next(err);
  }
}

async function trackApplication(req, res, next) {
  try {
    const application = await applicationService.trackApplication(
      req.params.trackingId
    );
    res.json({
      trackingId: application.tracking_id,
      status: application.status,
      fullName: application.full_name,
      destination: application.destination,
      visaType: application.visa_type,
      createdAt: application.created_at,
    });
  } catch (err) {
    next(err);
  }
}

async function listApplications(req, res, next) {
  try {
    const { status, limit, offset } = req.query;
    const applications = await applicationService.listApplications({
      status,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
    res.json({ applications });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const application = await applicationService.getById(req.params.id);
    res.json({ application });
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const note =
      typeof req.body.note === "string" && req.body.note.trim()
        ? req.body.note.trim()
        : null;
    const attachment = req.file ? req.file.buffer : null;
    const attachmentFilename = req.file
      ? (req.file.originalname || "attachment.pdf")
          .split(/[\\/]/)
          .pop()
          .replace(/[^\w.-]/g, "_")
          .slice(0, 200)
      : null;
    const application = await applicationService.updateStatus(
      req.params.id,
      req.body.status,
      { note, attachment, attachmentFilename }
    );
    res.json({ message: "Status updated.", application });
  } catch (err) {
    next(err);
  }
}

async function updatePayment(req, res, next) {
  try {
    const application = await applicationService.updatePayment(
      req.params.id,
      req.body.paymentStatus
    );
    res.json({ message: "Payment status updated.", application });
  } catch (err) {
    next(err);
  }
}

async function deleteApplication(req, res, next) {
  try {
    await applicationService.deleteApplication(req.params.id);
    res.json({ message: "Application deleted." });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createApplication,
  trackApplication,
  listApplications,
  getById,
  updateStatus,
  updatePayment,
  deleteApplication,
};
