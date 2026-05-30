import { OfferingRow, SessionRow } from "./repositories";
import { toLocal } from "./time";

export function presentSession(session: SessionRow, viewerTimezone: string) {
  return {
    id: session.id,
    offeringId: session.offering_id,
    teacherId: session.teacher_id,
    startsAt: session.starts_at.toISOString(),
    endsAt: session.ends_at.toISOString(),
    localStart: toLocal(session.starts_at, viewerTimezone),
    localEnd: toLocal(session.ends_at, viewerTimezone),
    timezone: viewerTimezone,
    teacherLocalStart: toLocal(session.starts_at, session.timezone),
    teacherLocalEnd: toLocal(session.ends_at, session.timezone),
    teacherTimezone: session.timezone
  };
}

export function presentOffering(offering: OfferingRow, sessions: SessionRow[], viewerTimezone: string) {
  return {
    id: offering.id,
    courseId: offering.course_id,
    courseTitle: offering.course_title,
    teacherId: offering.teacher_id,
    teacherName: offering.teacher_name,
    title: offering.title,
    timezone: offering.timezone,
    capacity: offering.capacity,
    createdAt: offering.created_at.toISOString(),
    sessions: sessions.map((session) => presentSession(session, viewerTimezone))
  };
}
