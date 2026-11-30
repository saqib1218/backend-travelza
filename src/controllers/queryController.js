const queryRepository = require("../repositories/queryRepository");
const ApiError = require("../utils/ApiError");

async function createQuery(req, res, next) {
  try {
    const { name, email, phone, topic, message } = req.body || {};
    const errors = {};

    if (!name || name.trim().length < 2) {
      errors.name = "Name is required.";
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "A valid email is required.";
    }
    if (!message || message.trim().length < 5) {
      errors.message = "Message is required.";
    }
    if (Object.keys(errors).length > 0) {
      throw new ApiError(400, "Validation failed", { details: errors });
    }

    const query = await queryRepository.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: (phone || "").trim(),
      topic: (topic || "general").trim(),
      message: message.trim(),
    });
    res.status(201).json({ message: "Enquiry received.", query });
  } catch (err) {
    next(err);
  }
}

async function listQueries(req, res, next) {
  try {
    const queries = await queryRepository.findAll({
      status: req.query.status,
    });
    res.json({ queries });
  } catch (err) {
    next(err);
  }
}

async function updateQueryStatus(req, res, next) {
  try {
    const query = await queryRepository.updateStatus(
      req.params.id,
      req.body.status
    );
    if (!query) throw new ApiError(404, "Query not found.");
    res.json({ message: "Status updated.", query });
  } catch (err) {
    next(err);
  }
}

async function deleteQuery(req, res, next) {
  try {
    const deleted = await queryRepository.remove(req.params.id);
    if (!deleted) throw new ApiError(404, "Query not found.");
    res.json({ message: "Query deleted." });
  } catch (err) {
    next(err);
  }
}

module.exports = { createQuery, listQueries, updateQueryStatus, deleteQuery };
