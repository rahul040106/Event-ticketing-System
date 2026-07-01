import createError from "http-errors";
import { z } from "zod";
import { Booking } from "../models/Booking.js";
import { Event } from "../models/Event.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createBookingCode, createHoldToken, createTicketQr, verifyTicketPayload } from "../services/ticketService.js";
import { env } from "../config/env.js";

export const holdSeatsSchema = z.object({
  params: z.object({ eventId: z.string().length(24) }),
  body: z.object({
    seatIds: z.array(z.string().min(2)).min(1).max(20)
  }),
  query: z.object({})
});

export const createBookingSchema = z.object({
  params: z.object({ eventId: z.string().length(24) }),
  body: z.object({
    holdToken: z.string().uuid(),
    seatIds: z.array(z.string().min(2)).min(1).max(20),
    customer: z.object({
      name: z.string().min(2).max(80),
      email: z.string().email(),
      phone: z.string().min(7).max(20)
    })
  }),
  query: z.object({})
});

export const verifyTicketSchema = z.object({
  params: z.object({}),
  body: z.object({ payload: z.string().min(20) }),
  query: z.object({})
});

export const holdSeats = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const seatIds = [...new Set(req.body.seatIds)];
  const holdToken = createHoldToken();
  const holdExpiresAt = new Date(Date.now() + env.seatHoldMinutes * 60 * 1000);

  const event = await Event.findById(eventId);
  if (!event || event.status !== "published") throw createError(404, "Event not found");
  if (event.salesEndAt && event.salesEndAt <= new Date()) throw createError(409, "Ticket sales have ended for this event");
  if (seatIds.length > event.ticketLimit) throw createError(400, `You can hold up to ${event.ticketLimit} seats for this event`);

  const now = new Date();
  const selectedSeats = event.seats.filter((seat) => seatIds.includes(seat.seatId));
  if (selectedSeats.length !== seatIds.length) throw createError(400, "One or more seats do not exist");

  const unavailable = selectedSeats.filter(
    (seat) => seat.status === "booked" || (seat.status === "held" && seat.holdExpiresAt && seat.holdExpiresAt > now)
  );
  if (unavailable.length) throw createError(409, "One or more selected seats are no longer available");

  for (const seat of selectedSeats) {
    seat.status = "held";
    seat.holdToken = holdToken;
    seat.holdExpiresAt = holdExpiresAt;
  }

  await event.save();

  res.status(201).json({
    data: {
      holdToken,
      holdExpiresAt,
      seats: selectedSeats.map(({ seatId, section, row, number, price }) => ({ seatId, section, row, number, price }))
    }
  });
});

export const createBooking = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { holdToken, customer } = req.body;
  const seatIds = [...new Set(req.body.seatIds)];

  const event = await Event.findById(eventId);
  if (!event || event.status !== "published") throw createError(404, "Event not found");
  if (event.salesEndAt && event.salesEndAt <= new Date()) throw createError(409, "Ticket sales have ended for this event");
  if (seatIds.length > event.ticketLimit) throw createError(400, `You can book up to ${event.ticketLimit} seats for this event`);

  const now = new Date();
  const selectedSeats = event.seats.filter((seat) => seatIds.includes(seat.seatId));
  if (selectedSeats.length !== seatIds.length) throw createError(400, "One or more seats do not exist");

  const invalid = selectedSeats.filter(
    (seat) => seat.status !== "held" || seat.holdToken !== holdToken || !seat.holdExpiresAt || seat.holdExpiresAt <= now
  );
  if (invalid.length) throw createError(409, "Seat hold expired or does not match selected seats");

  const bookingCode = createBookingCode();
  const seats = selectedSeats.map(({ seatId, section, row, number, price }) => ({
    seatId,
    section,
    row,
    number,
    price
  }));
  const totalAmount = seats.reduce((sum, seat) => sum + seat.price, 0);
  const { payload, qrCodeDataUrl } = await createTicketQr({
    bookingCode,
    eventId,
    customerEmail: customer.email,
    seatIds
  });

  for (const seat of selectedSeats) {
    seat.status = "booked";
    seat.holdToken = undefined;
    seat.holdExpiresAt = undefined;
  }

  try {
    await event.save();
  } catch (error) {
    if (error.name === "VersionError") throw createError(409, "Selected seats changed. Please refresh and try again");
    throw error;
  }

  const booking = await Booking.create({
    bookingCode,
    event: event._id,
    customer,
    seats,
    totalAmount,
    qrPayload: payload,
    qrCodeDataUrl
  });

  const populated = await Booking.findById(booking._id).populate("event", "title sport venue city startsAt imageUrl").lean();
  res.status(201).json({ data: populated });
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ bookingCode: req.params.bookingCode })
    .populate("event", "title sport venue city startsAt imageUrl")
    .lean();
  if (!booking) throw createError(404, "Booking not found");
  res.json({ data: booking });
});

export const verifyTicket = asyncHandler(async (req, res) => {
  const decoded = verifyTicketPayload(req.body.payload);
  const booking = await Booking.findOne({ bookingCode: decoded.sub }).populate("event", "title startsAt venue city").lean();
  if (!booking || booking.ticketStatus !== "valid") throw createError(404, "Valid ticket not found");

  res.json({
    data: {
      valid: true,
      bookingCode: booking.bookingCode,
      event: booking.event,
      seats: booking.seats,
      customer: booking.customer
    }
  });
});
