-- CodeClash SQL Challenge Database Setup
-- Run this in pgAdmin 4 against a SEPARATE database named `codeclash_challenges`.
-- NEVER run this in the main `codeclash` app database.

-- 1. Create a read-only role for running player SQL queries (change password!)
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'sql_reader') THEN
    CREATE ROLE sql_reader WITH LOGIN PASSWORD 'changeme';
  END IF;
END
$$;

-- 2. Challenge tables
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS departments;

CREATE TABLE departments (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL
);

CREATE TABLE employees (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  dept_id INT REFERENCES departments(id),
  salary INT NOT NULL,
  email VARCHAR(100) NOT NULL
);

CREATE TABLE customers (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  city VARCHAR(50) NOT NULL
);

CREATE TABLE orders (
  id INT PRIMARY KEY,
  customer_id INT REFERENCES customers(id),
  amount INT NOT NULL,
  status VARCHAR(20) NOT NULL
);

-- 3. Sample data
INSERT INTO departments (id, name) VALUES
  (1, 'Engineering'),
  (2, 'Design'),
  (3, 'Sales');

INSERT INTO employees (id, name, dept_id, salary, email) VALUES
  (1, 'Alice', 1, 95000, 'alice@acme.io'),
  (2, 'Bob', 1, 82000, 'bob@acme.io'),
  (3, 'Carol', 2, 76000, 'carol@acme.io'),
  (4, 'David', 3, 82000, 'david@acme.io'),
  (5, 'Eve', 1, 110000, 'alice@acme.io'),
  (6, 'Frank', 2, 68000, 'frank@acme.io');

INSERT INTO customers (id, name, city) VALUES
  (1, 'Maya', 'Delhi'),
  (2, 'Liam', 'Mumbai'),
  (3, 'Noah', 'Delhi'),
  (4, 'Zoe', 'Pune');

INSERT INTO orders (id, customer_id, amount, status) VALUES
  (1, 1, 250, 'paid'),
  (2, 1, 150, 'paid'),
  (3, 2, 500, 'pending'),
  (4, 3, 300, 'paid'),
  (5, 3, 200, 'cancelled');

-- 4. Lock down permissions so sql_reader is strictly SELECT-only
REVOKE ALL ON DATABASE codeclash_challenges FROM PUBLIC;
GRANT CONNECT ON DATABASE codeclash_challenges TO sql_reader;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO sql_reader;
GRANT SELECT ON TABLE departments, employees, customers, orders TO sql_reader;
ALTER ROLE sql_reader SET default_transaction_read_only = on;
ALTER ROLE sql_reader SET statement_timeout = '2s';
