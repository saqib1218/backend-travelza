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

function validateCreateInput(data) {
  const { fullName, email, phone, destination, visaType } = data || {};
  const errors = {};

  if (!fullName || typeof fullName !== "string" || fullName.trim().length < 2) {
    errors.fullName = "Full name is required (min 2 characters).";
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "A valid email is required.";
  }
  if (!phone || phone.trim().length < 7) {
    errors.phone = "A valid phone number is required.";
  }
  if (!destination || destination.trim().length < 2) {
    errors.destination = "Destination country is required.";
  }
  if (!VALID_VISA_TYPES.includes(visaType)) {
    errors.visaType = `Visa type must be one of: ${VALID_VISA_TYPES.join(", ")}.`;
  }

  return errors;
}

async function createApplication(data) {
  const errors = validateCreateInput(data);
  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, "Validation failed", { details: errors });
  }

  const { application, notificationId } = await applicationRepository.create({
    trackingId: generateTrackingId(),
    fullName: data.fullName.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone.trim(),
    destination: data.destination.trim(),
    visaType: data.visaType,
    travellers: Array.isArray(data.travellers) ? data.travellers : [],
  });

  notificationService.dispatch(notificationId);

  return application;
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

async function updateStatus(id, status) {
  if (!VALID_STATUSES.includes(status)) {
    throw new ApiError(
      400,
      `Status must be one of: ${VALID_STATUSES.join(", ")}.`
    );
  }

  const result = await applicationRepository.updateStatus(id, status);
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
