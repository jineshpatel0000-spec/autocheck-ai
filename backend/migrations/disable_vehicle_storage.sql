-- Apply once to the production database for session-only inspections.
-- Existing rows must be removed before these constraints can be added.
BEGIN;
ALTER TABLE public.vehicles ADD CONSTRAINT no_saved_vehicle_records CHECK (false);
ALTER TABLE public.vehicle_photos ADD CONSTRAINT no_saved_vehicle_photos CHECK (false);
ALTER TABLE public.vehicle_photo_contents ADD CONSTRAINT no_saved_photo_contents CHECK (false);
ALTER TABLE public.inspections ADD CONSTRAINT no_saved_inspections CHECK (false);
COMMIT;
