import createError from "http-errors";
import { Event } from "../models/Event.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listEvents = asyncHandler(async (req, res) => {
  const { search = "", sport = "", city = "", date = "" } = req.query;
  const filter = { status: "published", startsAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } };

  if (sport) filter.sport = sport;
  if (city) filter.city = city;
  if (search) filter.$text = { $search: search };
  if (date) {
    const start = new Date(`${date}T00:00:00.000Z`);
    const end = new Date(`${date}T23:59:59.999Z`);
    filter.startsAt = { $gte: start, $lte: end };
  }

  const events = await Event.find(filter)
    .select("-seats")
    .sort({ startsAt: 1 })
    .lean();

  const facets = await Event.aggregate([
    { $match: { status: "published", startsAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } },
    {
      $facet: {
        sports: [{ $group: { _id: "$sport" } }, { $sort: { _id: 1 } }],
        cities: [{ $group: { _id: "$city" } }, { $sort: { _id: 1 } }]
      }
    }
  ]);

  res.json({
    data: {
      events,
      filters: {
        sports: facets[0]?.sports.map((item) => item._id) || [],
        cities: facets[0]?.cities.map((item) => item._id) || []
      }
    }
  });
});

export const getEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId).lean();
  if (!event || event.status !== "published") throw createError(404, "Event not found");

  const seats = event.seats.map(({ holdToken: _holdToken, ...seat }) => {
    const expiredHold = seat.status === "held" && seat.holdExpiresAt && seat.holdExpiresAt < new Date();
    return {
      ...seat,
      status: expiredHold ? "available" : seat.status,
      holdExpiresAt: undefined
    };
  });

  res.json({ data: { ...event, seats } });
});
