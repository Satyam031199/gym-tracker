-- The muscles a user says an exercise works, for the body heatmap. One row per user and exercise name.
-- exercise_key is the name as exerciseKey() matches it: trimmed, single-spaced, lower case.
-- Muscle names are checked by the app (isMuscle). As with workout_set there is no foreign key to neon_auth."user":
-- deleting an account must also delete these rows.
create table exercise_muscle (
  user_id uuid not null,
  exercise_key text not null check (char_length(exercise_key) between 1 and 80),
  primary_muscles text[] not null check (cardinality(primary_muscles) between 1 and 16),
  secondary_muscles text[] not null default '{}' check (cardinality(secondary_muscles) <= 16),
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_key)
);
