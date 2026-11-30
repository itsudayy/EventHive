import { pool } from "../../config/db";
import type {
  Booking,
  BookingEventSummary,
  BookingWithEvent,
  CreateBookingPayload,
  Event,
} from "../../types";
import { AppError } from "../../utils/AppError";

const createBooking = async (
  payload: CreateBookingPayload,
  attendeeId: number
): Promise<Booking> => {
  const { event_id, tickets_booked } = payload ?? {};

  if (
    typeof event_id !== "number" ||
    !Number.isInteger(event_id) ||
    event_id <= 0
  ) {
    throw new AppError(400, "Valid event_id is required");
  }

  if (
    typeof tickets_booked !== "number" ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0
  ) {
    throw new AppError(400, "tickets_booked must be at least 1");
  }

  const eventResult = await pool.query<Event & { is_past: boolean }>(
    `SELECT *, (date <= NOW()) AS is_past FROM events WHERE id = $1`,
    [event_id]
  );

  if (eventResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const event = eventResult.rows[0];

  if (event.organizer_id === attendeeId) {
    throw new AppError(403, "Organizers cannot book tickets for their own events");
  }

  if (event.is_past) {
    throw new AppError(400, "Cannot book tickets for an event that has already passed");
  }

  const seatUpdate = await pool.query<{ price: string }>(
    `UPDATE events
     SET available_seats = available_seats - $1, updated_at = NOW()
     WHERE id = $2 AND available_seats >= $1
     RETURNING price`,
    [tickets_booked, event_id]
  );

  if (seatUpdate.rowCount === 0) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  const totalPrice = (Number(seatUpdate.rows[0].price) * tickets_booked).toFixed(2);

  const bookingResult = await pool.query<Booking>(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
     VALUES ($1, $2, $3, $4, 'confirmed')
     RETURNING *`,
    [event_id, attendeeId, tickets_booked, totalPrice]
  );

  return bookingResult.rows[0];
};

const getUserBookings = async (attendeeId: number): Promise<BookingWithEvent[]> => {
  const bookingsResult = await pool.query<Booking>(
    `SELECT id, event_id, tickets_booked, total_price, status, created_at
     FROM bookings
     WHERE attendee_id = $1
     ORDER BY created_at DESC`,
    [attendeeId]
  );

  const bookingsWithEvent: BookingWithEvent[] = [];

  for (const booking of bookingsResult.rows) {
    const eventResult = await pool.query<BookingEventSummary>(
      `SELECT id, title, date, location FROM events WHERE id = $1`,
      [booking.event_id]
    );

    bookingsWithEvent.push({
      id: booking.id,
      event: eventResult.rows[0],
      tickets_booked: booking.tickets_booked,
      total_price: booking.total_price,
      status: booking.status,
      created_at: booking.created_at,
    });
  }

  return bookingsWithEvent;
};

const cancelBooking = async (
  bookingId: number,
  userId: number
): Promise<Booking> => {
  const bookingResult = await pool.query<Booking>(
    `SELECT * FROM bookings WHERE id = $1`,
    [bookingId]
  );

  if (bookingResult.rowCount === 0) {
    throw new AppError(404, "Booking not found");
  }

  const booking = bookingResult.rows[0];

  if (booking.attendee_id !== userId) {
    throw new AppError(403, "Forbidden access");
  }

  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }

  const eventResult = await pool.query<{ is_past: boolean }>(
    `SELECT (date <= NOW()) AS is_past FROM events WHERE id = $1`,
    [booking.event_id]
  );

  if ((eventResult.rowCount ?? 0) > 0 && eventResult.rows[0].is_past) {
    throw new AppError(400, "Cannot cancel booking after the event has started");
  }

  const cancelledResult = await pool.query<Booking>(
    `UPDATE bookings
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1 AND status = 'confirmed'
     RETURNING *`,
    [bookingId]
  );

  if (cancelledResult.rowCount === 0) {
    throw new AppError(409, "Booking is already cancelled");
  }

  await pool.query(
    `UPDATE events
     SET available_seats = available_seats + $1, updated_at = NOW()
     WHERE id = $2`,
    [booking.tickets_booked, booking.event_id]
  );

  return cancelledResult.rows[0];
};

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
