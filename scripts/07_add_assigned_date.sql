-- Track when an asset was actually handed to its current holder,
-- separate from purchase_date (which is when it was bought).
ALTER TABLE assets ADD COLUMN IF NOT EXISTS assigned_date DATE;
