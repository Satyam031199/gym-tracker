-- Set photos were removed from the app on 25 Dec 2026. The stored photos were deleted and every
-- photo_key cleared first (by a one-off script, since removed), so this drops an empty column.
alter table workout_set drop column photo_key;
