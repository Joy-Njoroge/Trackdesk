-- Insert sample users (passwords will be handled by Supabase Auth)
INSERT INTO users (id, email, name, role, department, employee_id) VALUES
    ('550e8400-e29b-41d4-a716-446655440001', 'admin@trackdesk.com', 'System Administrator', 'it_admin', 'IT Department', 'IT001'),
    ('550e8400-e29b-41d4-a716-446655440002', 'tech@trackdesk.com', 'IT Technician', 'it_technician', 'IT Department', 'IT002'),
    ('550e8400-e29b-41d4-a716-446655440003', 'john.doe@trackdesk.com', 'John Doe', 'employee', 'Marketing', 'MKT001'),
    ('550e8400-e29b-41d4-a716-446655440004', 'jane.smith@trackdesk.com', 'Jane Smith', 'employee', 'Sales', 'SAL001');

-- Insert sample assets
INSERT INTO assets (name, type, model, serial_number, status, condition, location) VALUES
    ('Dell Laptop', 'Laptop', 'Dell XPS 13', 'DL001234', 'available', 'excellent', 'IT Storage'),
    ('HP Printer', 'Printer', 'HP LaserJet Pro', 'HP567890', 'available', 'good', 'Office Floor 2'),
    ('iPhone 13', 'Mobile Device', 'iPhone 13 Pro', 'IP987654', 'assigned', 'excellent', 'Marketing Dept'),
    ('Monitor', 'Display', 'Samsung 27"', 'SM246810', 'available', 'good', 'IT Storage');

-- Insert sample tickets
INSERT INTO tickets (title, description, status, priority, category, requester_id, asset_id) VALUES
    ('Laptop not starting', 'My laptop won''t turn on after the latest update', 'open', 'high', 'Hardware', '550e8400-e29b-41d4-a716-446655440003', (SELECT id FROM assets WHERE serial_number = 'DL001234')),
    ('Printer paper jam', 'The office printer keeps jamming when printing', 'in_progress', 'medium', 'Hardware', '550e8400-e29b-41d4-a716-446655440004', (SELECT id FROM assets WHERE serial_number = 'HP567890')),
    ('Software installation request', 'Need Adobe Creative Suite installed on my workstation', 'open', 'low', 'Software', '550e8400-e29b-41d4-a716-446655440003', NULL);

-- Insert sample asset requests
INSERT INTO asset_requests (requester_id, asset_type, justification, status) VALUES
    ('550e8400-e29b-41d4-a716-446655440003', 'Laptop', 'Current laptop is 5 years old and running slowly', 'pending'),
    ('550e8400-e29b-41d4-a716-446655440004', 'Monitor', 'Need dual monitor setup for better productivity', 'approved');
