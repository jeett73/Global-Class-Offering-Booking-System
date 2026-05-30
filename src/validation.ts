import { DateTime } from "luxon";
import { z } from "zod";

export const uuid = z.string().uuid();

export const timezone = z.string().refine((value) => DateTime.local().setZone(value).isValid, {
  message: "Must be a valid IANA timezone"
});

export const localDateTime = z.string().refine(
  (value) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value) && DateTime.fromISO(value).isValid,
  { message: "Invalid local datetime" }
);

export const createOfferingSchema = z.object({
  courseId: uuid,
  teacherId: uuid,
  title: z.string().trim().min(1).max(120),
  timezone: timezone.optional(),
  capacity: z.number().int().positive().max(1000).optional()
});

export const addSessionSchema = z.object({
  teacherId: uuid,
  localStart: localDateTime,
  localEnd: localDateTime,
  timezone: timezone.optional()
});

export const bookOfferingSchema = z.object({
  parentId: uuid,
  offeringId: uuid
});
