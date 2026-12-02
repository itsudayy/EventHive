# EventHive API

Backend REST API for **EventHive**, an event and ticket booking platform built with Node.js, TypeScript, Express 5, and PostgreSQL (`pg`).

## Links

- **Live Deployment URL:** https://event-hive-ivory.vercel.app
- **Technical Interview Videos:**
  - **JWT Authentication Flow:** https://www.youtube.com/watch?v=FBgJwQOBf2w
  - **Centralized Error Handling:** https://www.youtube.com/watch?v=_kSn-NyYXT0

## Project Overview

EventHive provides role-based event management and ticket booking with seat inventory tracking:

- **Attendee (`attendee`):** Register, log in, browse/search all events, book tickets, view own bookings, and cancel own bookings.
- **Organizer (`organizer`):** Create, update, and delete own events, plus book tickets for other organizers' events (booking own events is forbidden).

## Tech Stack

- **Runtime:** Node.js (LTS 22.x / 24.x)
- **Language:** TypeScript (`strict: true`)
- **Framework:** Express 5
- **Database:** PostgreSQL (NeonDB) with native `pg` (`Pool`) and parameterized SQL queries
- **Authentication:** `bcryptjs` + `jsonwebtoken` (JWT)

## Project Structure

```text
├── README.md
├── schema.sql
├── .env.example
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   └── error.middleware.ts
    ├── types/
    │   ├── index.ts
    │   └── express.d.ts
    ├── utils/
    │   ├── AppError.ts
    │   ├── parseId.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        │   ├── auth.route.ts
        │   ├── auth.controller.ts
        │   └── auth.service.ts
        ├── event/
        │   ├── event.route.ts
        │   ├── event.controller.ts
        │   └── event.service.ts
        └── booking/
            ├── booking.route.ts
            ├── booking.controller.ts
            └── booking.service.ts
```

## Setup Instructions

1. **Clone the repository:**
   ```bash
   git clone https://github.com/itsudayy/EventHive.git
   cd EventHive
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env` file in the root directory based on `.env.example`:
   ```env
   DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
   JWT_SECRET=your_jwt_secret_here
   JWT_EXPIRES_IN=7d
   PORT=5000
   ```

4. **Initialize the database schema:**
   Run the SQL statements in `schema.sql` against your PostgreSQL database to create the `users`, `events`, and `bookings` tables with all constraints.

5. **Run the development server:**
   ```bash
   npm run dev
   ```

6. **Type-check the project:**
   ```bash
   npm run typecheck
   ```

## Authentication Header

All protected endpoints accept the JWT token in either format:
- `Authorization: Bearer <JWT_TOKEN>`
- `Authorization: <JWT_TOKEN>`

## Standard Response Format

**Success:**
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error description"
}
```

## API Endpoints

### Auth

#### 1. User Registration
- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Body:**
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
  (`role` is optional and defaults to `attendee`. Accepted values: `attendee`, `organizer`.)
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer",
      "created_at": "2026-11-15T09:00:00.000Z",
      "updated_at": "2026-11-15T09:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation failure · `409` email already registered

#### 2. User Login
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Body:**
  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "<JWT_TOKEN>",
      "user": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com",
        "role": "organizer"
      }
    }
  }
  ```
- **Errors:** `400` validation failure · `401` invalid email or password

---

### Events

#### 3. Create Event
- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer`)
- **Body:**
  ```json
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500.00
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Event created successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation failure · `401` unauthorized · `403` forbidden

#### 4. Get All Events
- **Endpoint:** `GET /api/v1/events` (optional `?search=<keyword>`)
- **Access:** Public
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Events retrieved successfully",
    "data": []
  }
  ```

#### 5. Get Single Event by ID
- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "organizer": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com"
      },
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
- **Errors:** `400` invalid id · `404` event not found

#### 6. Update Event
- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` who created the event)
- **Body (any subset of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`):**
  ```json
  {
    "title": "TypeScript Masterclass",
    "total_seats": 60
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event updated successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Masterclass",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 60,
      "available_seats": 60,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T11:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` invalid input / empty body / `total_seats` below sold tickets · `401` · `403` · `404`

#### 7. Delete Event
- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` who created the event)
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event deleted successfully",
    "data": null
  }
  ```
- **Errors:** `400` event has confirmed bookings · `401` · `403` · `404`

---

### Bookings

#### 8. Book Event Tickets
- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`, cannot book own event)
- **Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T11:15:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation failure / event passed / insufficient seats · `401` · `403` organizer booking own event · `404` event not found

#### 9. Get User Bookings
- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (returns authenticated user's bookings, newest first)
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
      {
        "id": 1,
        "event": {
          "id": 1,
          "title": "TypeScript Masterclass",
          "date": "2026-12-10T10:00:00.000Z",
          "location": "Dhaka Tech Hub"
        },
        "tickets_booked": 2,
        "total_price": "3000.00",
        "status": "confirmed",
        "created_at": "2026-11-15T11:15:00.000Z"
      }
    ]
  }
  ```
- **Errors:** `401` unauthorized

#### 10. Cancel Booking
- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner)
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Booking cancelled successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "cancelled",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T12:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` invalid id / event already passed · `401` · `403` not booking owner · `404` booking not found · `409` already cancelled
