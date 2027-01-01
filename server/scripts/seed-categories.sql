/* Default business expense categories */

INSERT INTO category (name)
VALUES
    ('Advertising & Marketing'),
    ('Auto & Transportation'),
    ('Client Gifts'),
    ('Education & Training'),
    ('Equipment'),
    ('Insurance'),
    ('Meals'),
    ('Office Supplies'),
    ('Parking & Tolls'),
    ('Professional Fees'),
    ('Property Maintenance'),
    ('Software & Subscriptions'),
    ('Telephone & Internet'),
    ('Travel'),
    ('Utilities'),
    ('Other')
ON CONFLICT (name) DO NOTHING;