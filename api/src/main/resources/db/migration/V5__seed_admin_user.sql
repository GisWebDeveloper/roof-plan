-- Seed default company + first admin user
-- login: email = yersultan.saduakhas@gmail.com, phone = 87057174858
-- password (bcrypt): qwerty12Q!

WITH company_row AS (
    INSERT INTO companies (name, address)
    VALUES ('System Company', 'System / Seed')
    ON CONFLICT DO NOTHING
    RETURNING id
),
company_id_row AS (
    SELECT id FROM company_row
    UNION ALL
    SELECT id FROM companies WHERE name = 'System Company' LIMIT 1
),
user_row AS (
    INSERT INTO users (name, email, phone, password, company_id, blocked)
    SELECT
        'Admin' AS name,
        'yersultan.saduakhas@gmail.com' AS email,
        '87057174858' AS phone,
        '$2y$10$XpVnqevAjVrKgCNzbNPepeJzVG6LpJCj6CtPt7.Sl3ueEMJaYIzqW' AS password,
        (SELECT id FROM company_id_row) AS company_id,
        FALSE AS blocked
    ON CONFLICT (email) DO NOTHING
    RETURNING id
),
user_id_row AS (
    SELECT id FROM user_row
    UNION ALL
    SELECT id FROM users WHERE email = 'yersultan.saduakhas@gmail.com' LIMIT 1
),
admin_role_row AS (
    SELECT id FROM roles WHERE name = 'ADMIN' LIMIT 1
)
INSERT INTO user_roles (user_id, role_id)
SELECT (SELECT id FROM user_id_row), (SELECT id FROM admin_role_row)
ON CONFLICT DO NOTHING;

