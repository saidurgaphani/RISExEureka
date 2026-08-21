-- =============================================================================
-- Migration 007: Event & Announcements Public Read Policies & Deadline Update
-- =============================================================================

-- 1. Allow anyone (including anonymous landing page visitors) to read events to determine registration open/closed status
DROP POLICY IF EXISTS "Anyone can read active events" ON events;
DROP POLICY IF EXISTS "Anyone can read events" ON events;

CREATE POLICY "Anyone can read events"
  ON events FOR SELECT
  USING (true);

-- 2. Allow anyone to read published announcements
DROP POLICY IF EXISTS "Anyone can read published announcements" ON announcements;

CREATE POLICY "Anyone can read published announcements"
  ON announcements FOR SELECT
  USING (is_published = true);

-- 3. Ensure admins can perform ALL operations on events and announcements
DROP POLICY IF EXISTS "Admins can manage events" ON events;
CREATE POLICY "Admins can manage events"
  ON events FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can manage announcements" ON announcements;
CREATE POLICY "Admins can manage announcements"
  ON announcements FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- 4. Update default event deadline to 23 August 2026
UPDATE events
SET 
  registration_deadline = '2026-08-23T23:59:59+05:30',
  updated_at = NOW()
WHERE is_active = true OR id IS NOT NULL;
