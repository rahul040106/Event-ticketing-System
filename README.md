# Sports Event Ticketing System

Full-stack sports ticket booking app with:

- Node.js, Express, and MongoDB backend
- MongoDB Atlas connection
- Sports event listing
- Search and filters by event, sport, venue, and city
- Imported sports event catalogue stored in MongoDB
- Multiple dates for repeated events
- Interactive seat map
- Multiple venue layouts and seat price classes
- Seat holds with expiry
- Booking confirmation
- QR-code ticket generation and verification API
- React/Vite frontend

## Project Structure

```text
backend/
  src/
    controllers/
    models/
    routes/
    services/
    utils/
frontend/
  src/
```

## Requirements

- Node.js 20+
- npm
- MongoDB Atlas database access

## Setup

```bash
npm run install:all
```

Open [backend/.env](backend/.env) and replace `<db_password>` in `MONGO_URI` with your real Atlas database password.

Make sure your Atlas cluster allows your current IP address in **Network Access**. During development, Atlas also lets you temporarily allow access from anywhere with `0.0.0.0/0`, but use a tighter IP allowlist for production.

Seed imported sports events, multiple dates, local images, and full seat maps:

```bash
npm run seed
```

Run the backend:

```bash
npm run dev:backend
```

Run the frontend in another terminal:

```bash
npm run dev:frontend
```

Open:

```text
http://localhost:5173
```

## API

```text
GET    /health
GET    /api/events
GET    /api/events?search=cricket&sport=Cricket&city=Bengaluru
GET    /api/events/:eventId
POST   /api/bookings/events/:eventId/hold
POST   /api/bookings/events/:eventId/book
GET    /api/bookings/:bookingCode
POST   /api/bookings/verify
```

### Hold Seats

```json
{
  "seatIds": ["N-A-1", "N-A-2"]
}
```

### Confirm Booking

```json
{
  "holdToken": "uuid-from-hold-response",
  "seatIds": ["N-A-1", "N-A-2"],
  "customer": {
    "name": "Hemant",
    "email": "hemant@example.com",
    "phone": "9999999999"
  }
}
```

## Production Notes

- Replace `JWT_SECRET` with a long random secret before deployment.
- Put production environment variables in the hosting platform, not in source control.
- Keep MongoDB protected with authentication and backups.
- Keep imported event data in your own database and manage booking inventory inside this application.
- For high-volume ticketing, run MongoDB as a replica set and move booking confirmation into a multi-document transaction.
- Integrate a real payment gateway before issuing paid tickets in a public deployment.
