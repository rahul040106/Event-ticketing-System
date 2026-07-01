import { Router } from "express";
import { getEvent, listEvents } from "../controllers/eventController.js";

export const eventRouter = Router();

eventRouter.get("/", listEvents);
eventRouter.get("/:eventId", getEvent);
