-- Tables, and whether RLS is on (must be true)
select tablename, rowsecurity from pg_tables where schemaname = 'app';

-- Columns of every table
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'app'
order by table_name, ordinal_position;

-- Who may use the tables (anon must NOT appear)
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'app' and grantee in ('anon','authenticated','service_role')
order by table_name, grantee;
