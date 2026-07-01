import { connectDatabase } from "./config/db.js";
import { Event } from "./models/Event.js";
import { createSeatMap } from "./utils/createSeatMap.js";

const importedSportsEvents = [
  {
    title: "ICC Men's T20 World Cup 2026 Fan Screening",
    sport: "Cricket",
    league: "World Cricket",
    venue: "Phoenix Marketcity Arena",
    city: "Mumbai",
    layout: "stadium",
    dates: ["2026-07-18T19:00:00+05:30", "2026-07-19T19:00:00+05:30"],
    imageUrl: "/images/cricket.svg",
    tags: ["cricket", "screening", "world cup", "mumbai"],
    blocked: ["S-B-2", "S-B-3", "V-B-6"]
  },
  {
    title: "Delhi Heroes Half Marathon 2026",
    sport: "Running",
    league: "Half Marathon",
    venue: "Jawaharlal Nehru Stadium",
    city: "Delhi",
    layout: "stadium",
    dates: ["2026-08-02T05:30:00+05:30"],
    imageUrl: "/images/running.svg",
    tags: ["running", "marathon", "fitness", "delhi"],
    blocked: ["N-A-1", "N-A-2", "E-C-7"]
  },
  {
    title: "Delhi Legends Half Marathon 2026",
    sport: "Running",
    league: "Half Marathon",
    venue: "Major Dhyan Chand National Stadium",
    city: "Delhi",
    layout: "stadium",
    dates: ["2026-09-13T05:15:00+05:30"],
    imageUrl: "/images/running.svg",
    tags: ["running", "marathon", "delhi", "community"],
    blocked: ["E-A-4", "E-A-5", "S-C-8"]
  },
  {
    title: "Mumbai City FC Home Match",
    sport: "Football",
    league: "Indian Football",
    venue: "Mumbai Football Arena",
    city: "Mumbai",
    layout: "stadium",
    dates: ["2026-08-12T19:30:00+05:30", "2026-08-19T20:00:00+05:30"],
    imageUrl: "/images/football.svg",
    tags: ["football", "mumbai", "league", "night match"],
    blocked: ["N-A-1", "N-A-2", "E-C-7", "V-A-4"]
  },
  {
    title: "Bengaluru T20 Cricket Night",
    sport: "Cricket",
    league: "T20 Premier Cup",
    venue: "M Chinnaswamy Stadium",
    city: "Bengaluru",
    layout: "stadium",
    dates: ["2026-08-18T18:00:00+05:30", "2026-08-25T18:30:00+05:30"],
    imageUrl: "/images/cricket.svg",
    tags: ["cricket", "t20", "bengaluru", "family"],
    blocked: ["S-B-2", "S-B-3", "V-B-6"]
  },
  {
    title: "Hyderabad Tennis Championship",
    sport: "Tennis",
    league: "National Tennis Tour",
    venue: "Gachibowli Indoor Stadium",
    city: "Hyderabad",
    layout: "indoor",
    dates: ["2026-09-04T20:00:00+05:30", "2026-09-05T19:00:00+05:30", "2026-09-06T18:00:00+05:30"],
    imageUrl: "/images/tennis.svg",
    tags: ["tennis", "championship", "indoor", "hyderabad"],
    blocked: ["P-A-1", "P-A-2", "G-C-4"]
  },
  {
    title: "Pune Basketball Playoffs",
    sport: "Basketball",
    league: "National Basketball League",
    venue: "Shiv Chhatrapati Sports Complex",
    city: "Pune",
    layout: "arena",
    dates: ["2026-08-21T19:00:00+05:30", "2026-08-28T19:30:00+05:30"],
    imageUrl: "/images/basketball.svg",
    tags: ["basketball", "playoffs", "pune"],
    blocked: ["C-A-3", "L-B-8", "U-D-11"]
  },
  {
    title: "Kolkata Badminton Finals",
    sport: "Badminton",
    league: "India Open Series",
    venue: "Netaji Indoor Stadium",
    city: "Kolkata",
    layout: "indoor",
    dates: ["2026-09-12T17:00:00+05:30", "2026-09-13T18:00:00+05:30"],
    imageUrl: "/images/badminton.svg",
    tags: ["badminton", "finals", "kolkata"],
    blocked: ["P-B-5", "G-A-1", "S-D-12"]
  },
  {
    title: "Jaipur Kabaddi Clash",
    sport: "Kabaddi",
    league: "Pro Kabaddi Night",
    venue: "Sawai Mansingh Indoor Stadium",
    city: "Jaipur",
    layout: "arena",
    dates: ["2026-08-30T20:00:00+05:30"],
    imageUrl: "/images/kabaddi.svg",
    tags: ["kabaddi", "jaipur", "prime time"],
    blocked: ["C-B-1", "L-A-6", "U-E-10"]
  }
];

function expandEvents() {
  return importedSportsEvents.flatMap((template) =>
    template.dates.map((date, index) => {
      const startsAt = new Date(date);

      return {
        title: `${template.title}${template.dates.length > 1 ? ` - Day ${index + 1}` : ""}`,
        sport: template.sport,
        category: "Sports",
        league: template.league,
        venue: template.venue,
        city: template.city,
        startsAt,
        salesEndAt: new Date(startsAt.getTime() - 30 * 60 * 1000),
        imageUrl: template.imageUrl,
        tags: template.tags,
        source: {
          name: "Imported Sports Catalogue"
        },
        ticketLimit: 8,
        seats: createSeatMap(template.layout, template.blocked)
      };
    })
  );
}

async function seed() {
  await connectDatabase();
  await Event.deleteMany({});
  const events = expandEvents();
  await Event.insertMany(events);
  console.log(`Seeded ${events.length} imported sports event dates with full seat maps`);
  process.exit(0);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
