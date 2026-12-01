ALTER TABLE commerce_users
  ADD COLUMN IF NOT EXISTS username TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS commerce_users_username_lower_uidx
  ON commerce_users (LOWER(username))
  WHERE username IS NOT NULL;
