import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import QRCode from "qrcode";
import { env } from "../config/env.js";

export function createBookingCode() {
  return `ST-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export function createHoldToken() {
  return crypto.randomUUID();
}

export async function createTicketQr({ bookingCode, eventId, customerEmail, seatIds }) {
  const payload = jwt.sign(
    {
      iss: env.ticketIssuer,
      sub: bookingCode,
      eventId,
      customerEmail,
      seatIds
    },
    env.jwtSecret,
    { expiresIn: "30d" }
  );

  const qrCodeDataUrl = await QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 320
  });

  return { payload, qrCodeDataUrl };
}

export function verifyTicketPayload(payload) {
  return jwt.verify(payload, env.jwtSecret, {
    issuer: env.ticketIssuer
  });
}
