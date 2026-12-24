-- One logged set. user_id is the Neon Auth user id; every query filters on it.
-- No foreign key to neon_auth."user": that schema is managed by Neon. Deleting an account must also delete these rows and photos.
create table workout_set (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  exercise text not null check (char_length(exercise) between 1 and 80),
  weight_kg numeric(6, 2) not null check (weight_kg between 0 and 1000),
  reps integer not null check (reps between 1 and 1000),
  photo_key text,
  logged_at timestamptz not null default now()
);

create index workout_set_user_logged on workout_set (user_id, logged_at desc);
