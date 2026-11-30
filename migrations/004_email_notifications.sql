CREATE TABLE IF NOT EXISTS email_notifications (
  id SERIAL PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  recipient_email VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  message_id VARCHAR(255),
  sent_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_email_notifications_application_event UNIQUE (application_id, event_type)
);

CREATE INDEX IF NOT EXISTS idx_email_notifications_status ON email_notifications (status);
