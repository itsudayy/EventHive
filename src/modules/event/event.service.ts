import { pool } from "../../config/db";
import type {
  CreateEventPayload,
  Event,
  EventOrganizer,
  EventWithOrganizer,
  JwtUserPayload,
  UpdateEventPayload,
} from "../../types";
import { AppError } from "../../utils/AppError";

const isNonEmptyString = (val: unknown): val is string =>
  typeof val === "string" && val.trim().length > 0;

const parseIsoDate = (val: unknown): string => {
  if (typeof val !== "string" || !val.trim()) {
    throw new AppError(400, "Valid date is required");
  }
  const parsed = new Date(val);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, "Valid date is required");
  }
  return parsed.toISOString();
};

const parseValidPrice = (val: unknown): number => {
  if (
    (typeof val !== "number" && typeof val !== "string") ||
    val === "" ||
    Number.isNaN(Number(val)) ||
    Number(val) < 0
  ) {
    throw new AppError(400, "price must be 0 or greater");
  }
  return Number(val);
};

const createEvent = async (
  payload: CreateEventPayload,
  organizerId: number
): Promise<Event> => {
  const { title, description, category, date, location, total_seats, price } =
    payload ?? {};

  if (
    !isNonEmptyString(title) ||
    !isNonEmptyString(description) ||
    !isNonEmptyString(category) ||
    !isNonEmptyString(location)
  ) {
    throw new AppError(400, "title, description, category and location are required");
  }

  const normalizedDate = parseIsoDate(date);

  if (
    typeof total_seats !== "number" ||
    !Number.isInteger(total_seats) ||
    total_seats <= 0
  ) {
    throw new AppError(400, "total_seats must be greater than 0");
  }

  const validPrice = parseValidPrice(price);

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
      title.trim(),
      description.trim(),
      category.trim(),
      normalizedDate,
      location.trim(),
      total_seats,
      total_seats,
      validPrice,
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

const updateEvent = async (
  id: number,
  payload: UpdateEventPayload,
  user: JwtUserPayload
): Promise<Event> => {
  const existingResult = await pool.query<Event>(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );

  if (existingResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const existingEvent = existingResult.rows[0];

  if (user.role !== "organizer" || existingEvent.organizer_id !== user.id) {
    throw new AppError(403, "Forbidden access");
  }

  const body = payload ?? {};
  const stringFields: (keyof UpdateEventPayload)[] = [
    "title",
    "description",
    "category",
    "location",
  ];

  const setClauses: string[] = [];
  const values: unknown[] = [];

  for (const field of stringFields) {
    if (body[field] !== undefined) {
      if (!isNonEmptyString(body[field])) {
        throw new AppError(400, `${field} cannot be empty`);
      }
      values.push((body[field] as string).trim());
      setClauses.push(`${field} = $${values.length}`);
    }
  }

  if (body.date !== undefined) {
    values.push(parseIsoDate(body.date));
    setClauses.push(`date = $${values.length}`);
  }

  if (body.price !== undefined) {
    values.push(parseValidPrice(body.price));
    setClauses.push(`price = $${values.length}`);
  }

  if (body.total_seats !== undefined) {
    if (
      typeof body.total_seats !== "number" ||
      !Number.isInteger(body.total_seats) ||
      body.total_seats <= 0
    ) {
      throw new AppError(400, "total_seats must be greater than 0");
    }

    const soldResult = await pool.query<{ sold: number }>(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [id]
    );

    const sold = soldResult.rows[0].sold;
    const newAvailableSeats = body.total_seats - sold;

    if (newAvailableSeats < 0) {
      throw new AppError(
        400,
        "total_seats cannot be less than confirmed tickets already sold"
      );
    }

    values.push(body.total_seats);
    setClauses.push(`total_seats = $${values.length}`);
    values.push(newAvailableSeats);
    setClauses.push(`available_seats = $${values.length}`);
  }

  if (setClauses.length === 0) {
    throw new AppError(400, "At least one updatable field is required");
  }

  setClauses.push("updated_at = NOW()");
  values.push(id);

  const updatedResult = await pool.query<Event>(
    `UPDATE events
     SET ${setClauses.join(", ")}
     WHERE id = $${values.length}
     RETURNING *`,
    values
  );

  return updatedResult.rows[0];
};

const deleteEvent = async (id: number, user: JwtUserPayload): Promise<void> => {
  const existingResult = await pool.query<Event>(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );

  if (existingResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const existingEvent = existingResult.rows[0];

  if (user.role !== "organizer" || existingEvent.organizer_id !== user.id) {
    throw new AppError(403, "Forbidden access");
  }

  const confirmedBookings = await pool.query<{ id: number }>(
    `SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
    [id]
  );

  if ((confirmedBookings.rowCount ?? 0) > 0) {
    throw new AppError(400, "Cannot delete event with confirmed bookings");
  }

  await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
};

export const eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
