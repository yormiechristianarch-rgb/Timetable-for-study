CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notify_session_reminder BOOLEAN DEFAULT TRUE,
  notify_exam_reminder BOOLEAN DEFAULT TRUE,
  notify_goal_deadline BOOLEAN DEFAULT TRUE,
  notify_missed_session BOOLEAN DEFAULT TRUE,
  reminder_minutes_before INTEGER DEFAULT 30,
  preferred_start_time TIME DEFAULT '08:00',
  preferred_end_time TIME DEFAULT '22:00',
  weekly_study_target_hours DECIMAL(4,1) DEFAULT 20,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_settings_user ON user_settings(user_id);
