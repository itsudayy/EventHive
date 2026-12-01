export type Role = "attendee" | "organizer";

export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;

export interface JwtUserPayload {
  id: number;
  role: Role;
}

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: Role;
  created_at: Date | string;
  updated_at: Date | string;
}

export type PublicUser = Omit<User, "password">;

export interface Event {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date | string;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface PgError {
  code?: string;
  constraint?: string;
  column?: string;
}

export interface SignupPayload {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
}

export interface LoginPayload {
  email?: string;
  password?: string;
}

export interface CreateEventPayload {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  price?: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface EventOrganizer {
  id: number;
  name: string;
  email: string;
}

export interface EventWithOrganizer extends Event {
  organizer: EventOrganizer;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface CreateBookingPayload {
  event_id?: number;
  tickets_booked?: number;
}

export interface BookingEventSummary {
  id: number;
  title: string;
  date: Date | string;
  location: string;
}

export interface BookingWithEvent {
  id: number;
  event: BookingEventSummary;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date | string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}
