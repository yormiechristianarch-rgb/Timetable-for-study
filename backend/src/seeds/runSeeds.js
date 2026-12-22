require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Seeding demo data...');

    // Demo user
    const salt = await bcrypt.genSalt(12);
    const hash = await bcrypt.hash('Demo1234!', salt);

    const { rows: [user] } = await client.query(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ('Demo Student', 'demo@studytime.com', $1)
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      [hash]
    );

    await client.query('INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [user.id]);

    // Subjects
    const subjects = [
      { name: 'Mathematics', code: 'MATH101', color: '#3B82F6', priority: 'high', weekly_hours: 10 },
      { name: 'Physics', code: 'PHYS101', color: '#10B981', priority: 'high', weekly_hours: 8 },
      { name: 'Computer Science', code: 'CS101', color: '#8B5CF6', priority: 'medium', weekly_hours: 12 },
      { name: 'English Literature', code: 'ENG101', color: '#F59E0B', priority: 'medium', weekly_hours: 6 },
      { name: 'Chemistry', code: 'CHEM101', color: '#EF4444', priority: 'low', weekly_hours: 7 },
    ];

    for (const s of subjects) {
      await client.query(
        `INSERT INTO subjects (user_id, name, code, color, priority, weekly_hours_target)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
        [user.id, s.name, s.code, s.color, s.priority, s.weekly_hours]
      );
    }

    console.log('Demo data seeded. Login with demo@studytime.com / Demo1234!');
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(err => { console.error('Seed error:', err.message); process.exit(1); });
