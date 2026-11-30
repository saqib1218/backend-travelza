const pool = require("../db/pool");
const emailService = require("../services/emailService");
const notificationService = require("../services/notificationService");
const notificationRepository = require("../repositories/notificationRepository");

async function main() {
  const command = process.argv[2];

  if (command === "verify") {
    const result = await emailService.verify();
    console.log(JSON.stringify({ smtp: result }));
    process.exitCode = result.ok ? 0 : 1;
  } else if (command === "retry") {
    const summary = await notificationService.retryPending();
    console.log(JSON.stringify(summary));
  } else if (command === "status") {
    console.log(JSON.stringify(await notificationRepository.countByStatus()));
  } else {
    console.log("Usage: node src/scripts/emails.js <verify|retry|status>");
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error(
      JSON.stringify({ level: "error", ...emailService.describeError(err) })
    );
    process.exitCode = 1;
  })
  .finally(() => pool.end());
