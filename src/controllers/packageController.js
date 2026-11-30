const packageRepository = require("../repositories/packageRepository");
const ApiError = require("../utils/ApiError");

async function list(req, res, next) {
  try {
    const packages = await packageRepository.findAll();
    res.json({ packages });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { name, destination, price, processingTime, description } =
      req.body || {};
    if (!name || !price) {
      throw new ApiError(400, "Name and price are required.");
    }
    const pkg = await packageRepository.create({
      name,
      destination: destination || "all",
      price,
      processingTime: processingTime || "",
      description: description || "",
    });
    res.status(201).json({ package: pkg });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const pkg = await packageRepository.update(req.params.id, req.body || {});
    if (!pkg) throw new ApiError(404, "Package not found.");
    res.json({ package: pkg });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const deleted = await packageRepository.remove(req.params.id);
    if (!deleted) throw new ApiError(404, "Package not found.");
    res.json({ message: "Package deleted." });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };
