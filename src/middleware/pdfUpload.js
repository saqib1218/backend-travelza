const multer = require("multer");
const ApiError = require("../utils/ApiError");

const MAX_PDF_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new ApiError(400, "Only PDF files are allowed."));
    }
  },
});

function pdfAttachment(req, res, next) {
  upload.single("attachment")(req, res, (err) => {
    if (err instanceof ApiError) return next(err);
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(new ApiError(400, "PDF must be 5 MB or smaller."));
      }
      return next(new ApiError(400, "Invalid file upload."));
    }
    if (req.file) {
      const header = req.file.buffer.slice(0, 5).toString("latin1");
      if (header !== "%PDF-") {
        return next(new ApiError(400, "Uploaded file is not a valid PDF."));
      }
    }
    next();
  });
}

module.exports = pdfAttachment;
