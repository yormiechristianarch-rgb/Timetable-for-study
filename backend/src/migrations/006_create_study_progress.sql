CREATE TABLE IF NOT EXISTS study_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  record_date DATE NOT NULL,
  hours_studied DECIMAL(4,2) DEFAULT 0,
  sessions_completed INTEGER DEFAULT 0,
  sessions_missed INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, subject_id, record_date)
);

CREATE INDEX IF NOT EXISTS idx_progress_user_date ON study_progress(user_id, record_date);
CREATE INDEX IF NOT EXISTS idx_progress_subject ON study_progress(subject_id);
