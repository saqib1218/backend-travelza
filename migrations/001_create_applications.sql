CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  tracking_id VARCHAR(50) NOT NULL UNIQUE,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  destination VARCHAR(255) NOT NULL,
  visa_type VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_applications_tracking_id ON applications (tracking_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications (status);
