-- =============================================================================
-- Migration 008: Add dynamic timeline JSONB support to events table
-- =============================================================================

ALTER TABLE events ADD COLUMN IF NOT EXISTS timeline JSONB DEFAULT '[
  {
    "id": "1",
    "date": "23 AUG",
    "title": "Registration Deadline",
    "description": "Complete your application and Eureka! verification before 23:59 IST",
    "isActive": true
  },
  {
    "id": "2",
    "date": "28 AUG",
    "title": "Pitching Event",
    "description": "Campus competition & live jury evaluation",
    "isActive": false
  },
  {
    "id": "3",
    "date": "29 AUG",
    "title": "Results & Incubation",
    "description": "Awards and incubation onboarding",
    "isActive": false
  }
]'::jsonb;

-- Update existing event rows
UPDATE events
SET timeline = '[
  {
    "id": "1",
    "date": "23 AUG",
    "title": "Registration Deadline",
    "description": "Complete your application and Eureka! verification before 23:59 IST",
    "isActive": true
  },
  {
    "id": "2",
    "date": "28 AUG",
    "title": "Pitching Event",
    "description": "Campus competition & live jury evaluation",
    "isActive": false
  },
  {
    "id": "3",
    "date": "29 AUG",
    "title": "Results & Incubation",
    "description": "Awards and incubation onboarding",
    "isActive": false
  }
]'::jsonb
WHERE timeline IS NULL;
