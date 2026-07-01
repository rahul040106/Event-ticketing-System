import mongoose from "mongoose";

const bookedSeatSchema = new mongoose.Schema(
  {
    seatId: String,
    section: String,
    row: String,
    number: Number,
    price: Number
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true, index: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    customer: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, required: true, trim: true }
    },
    seats: { type: [bookedSeatSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ["paid", "refunded"],
      default: "paid"
    },
    ticketStatus: {
      type: String,
      enum: ["valid", "checked_in", "void"],
      default: "valid",
      index: true
    },
    qrCodeDataUrl: { type: String, required: true },
    qrPayload: { type: String, required: true }
  },
  { timestamps: true }
);

export const Booking = mongoose.model("Booking", bookingSchema);
