const app = require("./app");
const env = require("./config/env");
const emailService = require("./services/emailService");

app.listen(env.port, () => {
  console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);

  emailService.verify().then((result) => {
    const line = JSON.stringify({
      level: result.ok ? "info" : "error",
      event: result.ok ? "smtp_ready" : "smtp_verify_failed",
      ...(result.error || {}),
    });
    if (result.ok) console.log(line);
    else console.error(line);
  });
});
