import mongoose from "mongoose";

const seatSchema = new mongoose.Schema(
  {
    seatId: { type: String, required: true },
    section: { type: String, required: true },
    row: { type: String, required: true },
    number: { type: Number, required: true },
    price: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["available", "held", "booked"],
      default: "available",
      index: true
    },
    holdToken: { type: String },
    holdExpiresAt: { type: Date }
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    sport: { type: String, required: true, trim: true },
    category: { type: String, default: "Sports", trim: true },
    league: { type: String, trim: true },
    venue: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true, index: true },
    salesEndAt: { type: Date },
    imageUrl: { type: String, required: true },
    tags: { type: [String], default: [] },
    source: {
      name: { type: String, default: "Sports Ticketing" },
      externalUrl: { type: String }
    },
    ticketLimit: { type: Number, default: 8, min: 1, max: 20 },
    status: {
      type: String,
      enum: ["draft", "published", "cancelled"],
      default: "published",
      index: true
    },
    seats: { type: [seatSchema], default: [] }
  },
  { timestamps: true, optimisticConcurrency: true }
);

eventSchema.index({ title: "text", sport: "text", category: "text", league: "text", venue: "text", city: "text", tags: "text" });

export const Event = mongoose.model("Event", eventSchema);
