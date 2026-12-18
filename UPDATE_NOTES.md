# Session-only inspections

Vehicle details, photos and assessment results are held only in the current browser page. They are not uploaded or saved. Leaving or refreshing the inspection page clears the session.

The API no longer creates vehicle records, accepts photo uploads or saves inspections. The production database also rejects new vehicle, photo and inspection rows using the constraints in `backend/migrations/disable_vehicle_storage.sql`. Existing rows must be removed before applying that migration to another database. User accounts are unaffected.
