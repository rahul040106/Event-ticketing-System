import { Router } from "express";
import {
  createBooking,
  createBookingSchema,
  getBooking,
  holdSeats,
  holdSeatsSchema,
  verifyTicket,
  verifyTicketSchema
} from "../controllers/bookingController.js";
import { validate } from "../middleware/validate.js";

export const bookingRouter = Router();

bookingRouter.post("/events/:eventId/hold", validate(holdSeatsSchema), holdSeats);
bookingRouter.post("/events/:eventId/book", validate(createBookingSchema), createBooking);
bookingRouter.get("/:bookingCode", getBooking);
bookingRouter.post("/verify", validate(verifyTicketSchema), verifyTicket);
