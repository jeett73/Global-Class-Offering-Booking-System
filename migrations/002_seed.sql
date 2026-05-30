INSERT INTO teachers (id, name, timezone)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Aarav Teacher', 'Asia/Kolkata'),
  ('22222222-2222-2222-2222-222222222222', 'Maya Teacher', 'America/New_York')
ON CONFLICT (id) DO NOTHING;

INSERT INTO parents (id, name, timezone)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Riya Parent', 'America/Los_Angeles'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Noah Parent', 'Europe/London')
ON CONFLICT (id) DO NOTHING;

INSERT INTO courses (id, title, description)
VALUES
  ('33333333-3333-3333-3333-333333333333', 'Minecraft Coding', 'Weekly live coding class'),
  ('44444444-4444-4444-4444-444444444444', 'Roblox Game Design', 'Game design fundamentals')
ON CONFLICT (id) DO NOTHING;
