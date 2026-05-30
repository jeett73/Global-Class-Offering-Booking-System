import { DbClient } from "./db";

export type OfferingRow = {
  id: string;
  course_id: string;
  teacher_id: string;
  title: string;
  timezone: string;
  capacity: number;
  course_title: string;
  teacher_name: string;
  teacher_timezone: string;
  created_at: Date;
};

export type SessionRow = {
  id: string;
  offering_id: string;
  teacher_id: string;
  starts_at: Date;
  ends_at: Date;
  local_start: Date;
  local_end: Date;
  timezone: string;
};

export async function getTeacher(client: DbClient, teacherId: string) {
  const result = await client.query<{ id: string; timezone: string }>(
    "SELECT id, timezone FROM teachers WHERE id = $1",
    [teacherId]
  );
  return result.rows[0];
}

export async function getParent(client: DbClient, parentId: string) {
  const result = await client.query<{ id: string; timezone: string }>(
    "SELECT id, timezone FROM parents WHERE id = $1",
    [parentId]
  );
  return result.rows[0];
}

export async function getCourse(client: DbClient, courseId: string) {
  const result = await client.query<{ id: string }>("SELECT id FROM courses WHERE id = $1", [courseId]);
  return result.rows[0];
}

export async function getOffering(client: DbClient, offeringId: string) {
  const result = await client.query<OfferingRow>(
    `SELECT o.*, c.title AS course_title, t.name AS teacher_name, t.timezone AS teacher_timezone
     FROM offerings o
     JOIN courses c ON c.id = o.course_id
     JOIN teachers t ON t.id = o.teacher_id
     WHERE o.id = $1`,
    [offeringId]
  );
  return result.rows[0];
}

export async function listSessions(client: DbClient, offeringIds: string[]) {
  if (offeringIds.length === 0) return [];
  const result = await client.query<SessionRow>(
    `SELECT * FROM sessions
     WHERE offering_id = ANY($1::uuid[])
     ORDER BY starts_at ASC`,
    [offeringIds]
  );
  return result.rows;
}
