import { pool } from "../../config/db";
import type {
  CreateEventPayload,
  Event,
  EventOrganizer,
  EventWithOrganizer,
} from "../../types";
import { AppError } from "../../utils/AppError";

const createEvent = async (
  payload: CreateEventPayload,
  organizerId: number
): Promise<Event> => {
  const { title, description, category, date, location, total_seats, price } =
    payload ?? {};

  const result = await pool.query<Event>(
    `INSERT INTO events (
       title,
       description,
       category,
       date,
       location,
       total_seats,
       available_seats,
       price,
       organizer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      total_seats ?? null,
      price ?? null,
      organizerId,
    ]
  );

  return result.rows[0];
};

const getAllEvents = async (search?: string): Promise<Event[]> => {
  if (search && search.trim()) {
    const result = await pool.query<Event>(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search.trim()}%`]
    );
    return result.rows;
  }

  const result = await pool.query<Event>(
    `SELECT * FROM events ORDER BY created_at DESC`
  );
  return result.rows;
};

const getSingleEvent = async (id: number): Promise<EventWithOrganizer> => {
  const eventResult = await pool.query<Event>(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );

  if (eventResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const event = eventResult.rows[0];

  const organizerResult = await pool.query<EventOrganizer>(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [event.organizer_id]
  );

  return {
    id: event.id,
    title: event.title,
    description: event.description,
    category: event.category,
    date: event.date,
    location: event.location,
    total_seats: event.total_seats,
    available_seats: event.available_seats,
    price: event.price,
    organizer_id: event.organizer_id,
    organizer: organizerResult.rows[0],
    created_at: event.created_at,
    updated_at: event.updated_at,
  };
};

export const eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
};
