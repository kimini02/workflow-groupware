-- Preserve column widths and values. Uniqueness is enforced on the same comparison expression used by reads.
ALTER TABLE users DROP CONSTRAINT uk_users_email;
CREATE UNIQUE INDEX uk_users_email ON users (lower(user_email));
ALTER TABLE users DROP CONSTRAINT uk_users_login_id;
CREATE UNIQUE INDEX uk_users_login_id ON users (lower(login_id));
ALTER TABLE departments DROP CONSTRAINT uk_departments_code;
CREATE UNIQUE INDEX uk_departments_code ON departments (lower(code));
ALTER TABLE roles DROP CONSTRAINT uk_roles_code;
CREATE UNIQUE INDEX uk_roles_code ON roles (lower(code));
ALTER TABLE menus DROP CONSTRAINT uk_menus_code;
CREATE UNIQUE INDEX uk_menus_code ON menus (lower(code));
ALTER TABLE approval_forms DROP CONSTRAINT uk_approval_forms_code;
CREATE UNIQUE INDEX uk_approval_forms_code ON approval_forms (lower(code));
ALTER TABLE projects DROP CONSTRAINT uk_projects_key;
CREATE UNIQUE INDEX uk_projects_key ON projects (lower(project_key));
