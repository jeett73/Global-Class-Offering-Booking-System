import { Router } from "express";
import { pool, query } from "../db";
import { badRequest, notFound } from "../errors";
import { presentOffering, presentSession } from "../presenters";
import { getCourse, getOffering, getTeacher, listSessions, OfferingRow, SessionRow } from "../repositories";
import { localIntervalToUtc } from "../time";
import { addSessionSchema, createOfferingSchema, uuid } from "../validation";

export const teacherRouter = Router();

teacherRouter.post("/offerings", async (req, res, next) => {
  try {
    const input = createOfferingSchema.parse(req.body);
    const teacher = await getTeacher(pool, input.teacherId);
    if (!teacher) throw notFound("Teacher not found");

    const course = await getCourse(pool, input.courseId);
    if (!course) throw notFound("Course not found");

    const timezone = input.timezone ?? teacher.timezone;
    const result = await query<{ id: string }>(
      `INSERT INTO offerings (course_id, teacher_id, title, timezone, capacity)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [input.courseId, input.teacherId, input.title, timezone, input.capacity ?? 30]
    );

    const offering = await getOffering(pool, result.rows[0].id);
    res.status(201).json({ offering: presentOffering(offering, [], timezone) });
  } catch (error) {
    next(error);
  }
});

teacherRouter.post("/offerings/:offeringId/sessions", async (req, res, next) => {
  try {
    const offeringId = uuid.parse(req.params.offeringId);
    const input = addSessionSchema.parse(req.body);
    const offering = await getOffering(pool, offeringId);
    if (!offering) throw notFound("Offering not found");
    if (offering.teacher_id !== input.teacherId) throw badRequest("Teacher does not own this offering");

    const timezone = input.timezone ?? offering.timezone;
    const interval = localIntervalToUtc(input.localStart, input.localEnd, timezone);
    const result = await query<SessionRow>(
      `INSERT INTO sessions (offering_id, teacher_id, starts_at, ends_at, local_start, local_end, timezone)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        offeringId,
        input.teacherId,
        interval.startsAt,
        interval.endsAt,
        interval.localStart,
        interval.localEnd,
        timezone
      ]
    );

    res.status(201).json({ session: presentSession(result.rows[0], timezone) });
  } catch (error) {
    next(error);
  }
});

teacherRouter.get("/:teacherId/offerings", async (req, res, next) => {
  try {
    const teacherId = uuid.parse(req.params.teacherId);
    const teacher = await getTeacher(pool, teacherId);
    if (!teacher) throw notFound("Teacher not found");

    const offerings = await query<OfferingRow>(
      `SELECT o.*, c.title AS course_title, t.name AS teacher_name, t.timezone AS teacher_timezone
       FROM offerings o
       JOIN courses c ON c.id = o.course_id
       JOIN teachers t ON t.id = o.teacher_id
       WHERE o.teacher_id = $1
       ORDER BY o.created_at DESC`,
      [teacherId]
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
          teacher.timezone
        )
      )
    });
  } catch (error) {
    next(error);
  }
});
