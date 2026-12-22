CREATE TABLE IF NOT EXISTS examinations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  exam_date DATE NOT NULL,
  exam_time TIME,
  venue VARCHAR(255),
  duration_minutes INTEGER,
  topics_to_cover TEXT,
  preparation_status VARCHAR(20) DEFAULT 'not_started' CHECK (
    preparation_status IN ('not_started', 'in_progress', 'ready', 'completed')
  ),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exams_user_date ON examinations(user_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_exams_subject ON examinations(subject_id);
