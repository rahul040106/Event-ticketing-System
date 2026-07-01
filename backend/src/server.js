import { app } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { Event } from "./models/Event.js";

async function releaseExpiredHolds() {
  await Event.updateMany(
    { "seats.status": "held", "seats.holdExpiresAt": { $lte: new Date() } },
    {
      $set: {
        "seats.$[seat].status": "available",
        "seats.$[seat].holdToken": null,
        "seats.$[seat].holdExpiresAt": null
      }
    },
    {
      arrayFilters: [{ "seat.status": "held", "seat.holdExpiresAt": { $lte: new Date() } }]
    }
  );
}

async function start() {
  await connectDatabase();
  await releaseExpiredHolds();
  setInterval(releaseExpiredHolds, 60 * 1000).unref();

  const server = app.listen(process.env.PORT || 5000, () => {
    console.log(`API listening on http://localhost:${process.env.PORT || 5000}`);
  });

  const shutdown = async () => {
    console.log("Shutting down API...");
    server.close(() => process.exit(0));
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
