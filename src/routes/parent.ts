import { Router } from "express";
import { pool, query, transaction } from "../db";
import { badRequest, conflict, notFound } from "../errors";
import { presentOffering } from "../presenters";
import { getParent, listSessions, OfferingRow, SessionRow } from "../repositories";
import { bookOfferingSchema, timezone as timezoneSchema, uuid } from "../validation";

export const parentRouter = Router();

parentRouter.get("/offerings", async (req, res, next) => {
  try {
    const parentId = typeof req.query.parentId === "string" ? uuid.parse(req.query.parentId) : undefined;
    const parent = parentId ? await getParent(pool, parentId) : undefined;
    if (parentId && !parent) throw notFound("Parent not found");

    const viewerTimezone =
      parent?.timezone ?? (typeof req.query.timezone === "string" ? timezoneSchema.parse(req.query.timezone) : "UTC");

    const offerings = await query<OfferingRow>(
      `SELECT o.*, c.title AS course_title, t.name AS teacher_name, t.timezone AS teacher_timezone
       FROM offerings o
       JOIN courses c ON c.id = o.course_id
       JOIN teachers t ON t.id = o.teacher_id
       WHERE EXISTS (
         SELECT 1 FROM sessions s
         WHERE s.offering_id = o.id AND s.starts_at > now()
       )
       ORDER BY o.created_at DESC`
    );
    const sessions = await listSessions(
      pool,
      offerings.rows.map((offering) => offering.id)
    );

    res.json({
      offerings: offerings.rows.map((offering) =>
        presentOffering(
          offering,
          sessions.filter((session) => session.offering_id === offering.id),
          viewerTimezone
        )
      )
    });
  } catch (error) {
    next(error);
  }
});

parentRouter.post("/bookings", async (req, res, next) => {
  try {
    const input = bookOfferingSchema.parse(req.body);

    const booking = await transaction(async (client) => {
      const parent = await getParent(client, input.parentId);
      if (!parent) throw notFound("Parent not found");

      const offeringResult = await client.query<OfferingRow>(
        `SELECT o.*, c.title AS course_title, t.name AS teacher_name, t.timezone AS teacher_timezone
         FROM offerings o
         JOIN courses c ON c.id = o.course_id
         JOIN teachers t ON t.id = o.teacher_id
         WHERE o.id = $1
         FOR UPDATE OF o`,
        [input.offeringId]
      );
      const offering = offeringResult.rows[0];
      if (!offering) throw notFound("Offering not found");

      const sessionsResult = await client.query<SessionRow>(
        `SELECT * FROM sessions
         WHERE offering_id = $1 AND starts_at > now()
         ORDER BY starts_at ASC
         FOR SHARE`,
        [input.offeringId]
      );
      if (sessionsResult.rowCount === 0) {
        throw badRequest("Offering has no upcoming sessions to book");
      }

      const countResult = await client.query<{ count: string }>(
        "SELECT count(*)::text AS count FROM bookings WHERE offering_id = $1",
        [input.offeringId]
      );
      if (Number(countResult.rows[0].count) >= offering.capacity) {
        throw conflict("Offering is fully booked");
      }

      const bookingResult = await client.query<{ id: string }>(
        `INSERT INTO bookings (parent_id, offering_id)
         VALUES ($1, $2)
         RETURNING id`,
        [input.parentId, input.offeringId]
      );

      await client.query(
        `INSERT INTO booking_sessions (booking_id, parent_id, session_id, starts_at, ends_at)
         SELECT $1, $2, id, starts_at, ends_at
         FROM sessions
         WHERE offering_id = $3 AND starts_at > now()`,
        [bookingResult.rows[0].id, input.parentId, input.offeringId]
      );

      return {
        id: bookingResult.rows[0].id,
        parentTimezone: parent.timezone,
        offering,
        sessions: sessionsResult.rows
      };
    });

    res.status(201).json({
      booking: {
        id: booking.id,
        offering: presentOffering(booking.offering, booking.sessions, booking.parentTimezone)
      }
    });
  } catch (error) {
    next(error);
  }
});

parentRouter.get("/:parentId/bookings", async (req, res, next) => {
  try {
    const parentId = uuid.parse(req.params.parentId);
    const parent = await getParent(pool, parentId);
    if (!parent) throw notFound("Parent not found");

    const bookings = await query<OfferingRow & { booking_id: string; booking_created_at: Date }>(
      `SELECT b.id AS booking_id, b.created_at AS booking_created_at,
              o.*, c.title AS course_title, t.name AS teacher_name, t.timezone AS teacher_timezone
       FROM bookings b
       JOIN offerings o ON o.id = b.offering_id
       JOIN courses c ON c.id = o.course_id
       JOIN teachers t ON t.id = o.teacher_id
       WHERE b.parent_id = $1
       ORDER BY b.created_at DESC`,
      [parentId]
    );
    const sessions = await listSessions(
      pool,
      bookings.rows.map((booking) => booking.id)
    );

    res.json({
      bookings: bookings.rows.map((booking) => ({
        id: booking.booking_id,
        createdAt: booking.booking_created_at.toISOString(),
        offering: presentOffering(
          booking,
          sessions.filter((session) => session.offering_id === booking.id),
          parent.timezone
        )
      }))
    });
  } catch (error) {
    next(error);
  }
});
