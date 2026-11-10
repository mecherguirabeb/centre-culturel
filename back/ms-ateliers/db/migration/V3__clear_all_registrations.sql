BEGIN;

-- Supprimer toutes les inscriptions de workshop
TRUNCATE TABLE workshop_registrations CASCADE;

-- Supprimer toutes les inscriptions d'événement
TRUNCATE TABLE event_registrations CASCADE;

COMMIT;