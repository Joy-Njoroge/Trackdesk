-- Add branches/locations table for better organization
CREATE TABLE branches (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert the known branches
INSERT INTO branches (name, code, address) VALUES 
('Headquarters', 'HQ', 'Main Office'),
('Karimenu Branch', 'KAR', 'Karimenu Location'),
('Kigoro Branch', 'KIG', 'Kigoro Location');

-- Add branch_id and asset_number to assets table
ALTER TABLE assets ADD COLUMN branch_id UUID REFERENCES branches(id);
ALTER TABLE assets ADD COLUMN asset_number TEXT;
ALTER TABLE assets ADD COLUMN brand TEXT;

-- Create index for better performance
CREATE INDEX idx_assets_branch ON assets(branch_id);
CREATE INDEX idx_assets_asset_number ON assets(asset_number);

-- Enable RLS for branches table
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;

-- Update users table to include branch assignment
ALTER TABLE users ADD COLUMN branch_id UUID REFERENCES branches(id);
CREATE INDEX idx_users_branch ON users(branch_id);

-- Set default branch for existing users (if any)
UPDATE users SET branch_id = (SELECT id FROM branches WHERE code = 'HQ' LIMIT 1) WHERE branch_id IS NULL;
