-- The "ICT EQUIPMENT AS AT MARCH 2025" / branch sheets carry purchase cost and
-- depreciated book value per item, which the original schema had no columns for.
ALTER TABLE assets ADD COLUMN IF NOT EXISTS cost NUMERIC;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS book_value NUMERIC;
