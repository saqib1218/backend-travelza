const applicationRepository = require("../repositories/applicationRepository");
const { generateTrackingId } = require("../utils/trackingId");
const ApiError = require("../utils/ApiError");
const notificationService = require("./notificationService");

const VALID_VISA_TYPES = ["tourism", "business", "family"];
const VALID_STATUSES = [
  "submitted",
  "in_review",
  "processing",
  "approved",
  "rejected",
];

function buildApplicants(data) {
  const shared = {
    destination: (data.destination || "").trim(),
    visaType: data.visaType,
  };
  const travellers = Array.isArray(data.travellers) ? data.travellers : [];

  if (travellers.length === 0) {
    return [
      {
        fullName: (data.fullName || "").trim(),
        email: (data.email || "").trim().toLowerCase(),
        phone: (data.phone || "").trim(),
        travellers: [],
        ...shared,
      },
    ];
  }

  return travellers.map((t) => ({
    fullName:
      `${(t.firstName || "").trim()} ${(t.lastName || "").trim()}`.trim() ||
      (data.fullName || "").trim(),
    email: String(t.email || data.email || "")
      .trim()
      .toLowerCase(),
    phone: t.phone
      ? `${t.phoneCode || ""}${t.phone}`.trim()
      : (data.phone || "").trim(),
    travellers: [t],
    ...shared,
  }));
}

function validateCreateInput(data) {
  const errors = {};

  if (!data.destination || data.destination.trim().length < 2) {
    errors.destination = "Destination country is required.";
  }
  if (!VALID_VISA_TYPES.includes(data.visaType)) {
    errors.visaType = `Visa type must be one of: ${VALID_VISA_TYPES.join(", ")}.`;
  }

  const applicants = buildApplicants(data);
  applicants.forEach((a, i) => {
    const prefix = applicants.length > 1 ? `travellers[${i}].` : "";
    if (!a.fullName || a.fullName.length < 2) {
      errors[`${prefix}fullName`] =
        "Full name is required (min 2 characters).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email)) {
      errors[`${prefix}email`] = "A valid email is required.";
    }
    if (!a.phone || a.phone.length < 7) {
      errors[`${prefix}phone`] = "A valid phone number is required.";
    }
  });

  return { errors, applicants };
}

async function createApplication(data) {
  const { errors, applicants } = validateCreateInput(data || {});
  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, "Validation failed", { details: errors });
  }

  const withIds = applicants.map((a) => ({
    ...a,
    trackingId: generateTrackingId(),
  }));

  const created = await applicationRepository.createMany(withIds);

  created.forEach((c) => notificationService.dispatch(c.notificationId));

  return created.map((c) => c.application);
}

async function trackApplication(trackingId) {
  const application = await applicationRepository.findByTrackingId(trackingId);
  if (!application) {
    throw new ApiError(404, "Application not found.");
  }
  return application;
}

async function listApplications(filters) {
  return applicationRepository.findAll(filters);
}

async function getById(id) {
  const application = await applicationRepository.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found.");
  }
  return application;
}

async function updateStatus(
  id,
  status,
  { note = null, attachment = null, attachmentFilename = null } = {}
) {
  if (!VALID_STATUSES.includes(status)) {
    throw new ApiError(
      400,
      `Status must be one of: ${VALID_STATUSES.join(", ")}.`
    );
  }

  const result = await applicationRepository.updateStatus(id, status, {
    note,
    attachment,
    attachmentFilename,
  });
  if (!result) {
    throw new ApiError(404, "Application not found.");
  }

  notificationService.dispatch(result.notificationId);

  return result.application;
}

async function updatePayment(id, paymentStatus) {
  const application = await applicationRepository.updatePayment(id, paymentStatus);
  if (!application) {
    throw new ApiError(404, "Application not found.");
  }
  return application;
}

async function deleteApplication(id) {
  const deleted = await applicationRepository.remove(id);
  if (!deleted) {
    throw new ApiError(404, "Application not found.");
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
