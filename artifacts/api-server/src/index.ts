import app from "./app";
import { logger } from "./lib/logger";
import { cleanupExpiredRecordingUploads } from "./routes/feedback-recordings";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  void cleanupExpiredRecordingUploads().catch((error) => logger.warn({ err: error }, "Expired audio upload cleanup failed"));
});

const cleanupTimer = setInterval(() => {
  void cleanupExpiredRecordingUploads().catch((error) => logger.warn({ err: error }, "Expired audio upload cleanup failed"));
}, 5 * 60 * 1000);
cleanupTimer.unref();
