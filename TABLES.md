
# Production Database Schema & SQL Guide

This document details the PostgreSQL schema used in the Housing Manager application and provides instructions for accessing and manipulating data directly.

---

## 1. Accessing the Database Directly

Since the database runs inside a Docker container named `housing-manager-postgres-1` (or similar, depending on the folder name), you can access it via the command line.

### Step 1: Open the SQL Shell
Run this command in your terminal:
```bash
docker exec -it housing-manager-postgres-1 psql -U admin -d housing_db
```
*   `docker exec -it`: Execute interactive command.
*   `housing-manager-postgres-1`: The container name (check with `docker ps`).
*   `psql`: The PostgreSQL command-line interface.
*   `-U admin`: Login as user `admin`.
*   `-d housing_db`: Connect to database `housing_db`.

### Step 2: Basic Navigation Commands
*   `\dt` : List all tables.
*   `\d table_name` : Show details (columns) of a specific table.
*   `\q` : Quit the shell.

---

## 2. Table Definitions & SQL Examples

Below are the commands for **DDL** (Defining Structure), **DQL** (Querying), **DML** (Modifying Data), **DCL** (Permissions), and **TCL** (Transactions).

### A. `beneficiaries` Table
*The Master Ledger containing all applicant details.*

#### DQL (Query Data)
**Find a beneficiary by Application Number:**
```sql
SELECT id, name, status, paid_amount 
FROM beneficiaries 
WHERE application_number = 'PMAY-2025-001';
```

**Find all beneficiaries with pending payments:**
```sql
SELECT name, contact_number, (total_cost - paid_amount) as pending 
FROM beneficiaries 
WHERE paid_amount < total_cost;
```

#### DML (Update/Insert)
**Manually update a phone number:**
```sql
UPDATE beneficiaries 
SET contact_number = '9876543210' 
WHERE application_number = 'PMAY-2025-001';
```

**Delete a beneficiary (Warning: Cascades to payments):**
```sql
DELETE FROM beneficiaries WHERE id = 'BEN-123-UUID';
```

---

### B. `payments` Table
*Transactional history linked to beneficiaries.*

#### DQL
**Sum of all payments for a specific date:**
```sql
SELECT SUM(amount) 
FROM payments 
WHERE date = '2024-05-20';
```

#### DML
**Insert a manual payment record:**
```sql
INSERT INTO payments (id, beneficiary_id, amount, type, transaction_id, date, status)
VALUES ('PAY-MANUAL-001', 'BEN-UUID-HERE', 50000, 'Share', 'UTR998877', '2024-05-21', 'Verified');
```

---

### C. `users` Table
*Staff login credentials and RBAC.*

#### DQL
**List all active staff members:**
```sql
SELECT username, role, last_login 
FROM users 
WHERE is_active = TRUE;
```

#### DML
**Reset a locked user account:**
```sql
UPDATE users 
SET is_blocked = FALSE, failed_login_attempts = 0 
WHERE username = 'staff_01';
```

---

### D. `projects` & `units` Tables
*Inventory configuration.*

#### DQL
**Count occupied vs vacant units in a project:**
```sql
SELECT status, COUNT(*) 
FROM units 
WHERE project_id = (SELECT id FROM projects WHERE name = 'KIWALE HEIGHTS')
GROUP BY status;
```

---

## 3. Advanced SQL Command Reference

### DDL (Data Definition Language) - Structure Changes
*Use these if you need to add columns in the future.*

**Add a new column to beneficiaries:**
```sql
ALTER TABLE beneficiaries ADD COLUMN spouse_name VARCHAR(255);
```

**Create a new index for faster searching:**
```sql
CREATE INDEX idx_ben_contact ON beneficiaries(contact_number);
```

### DCL (Data Control Language) - Permissions
*Manage who can access the data.*

**Create a read-only user for reporting:**
```sql
CREATE USER reporter WITH PASSWORD 'report123';
GRANT CONNECT ON DATABASE housing_db TO reporter;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO reporter;
```

### TCL (Transaction Control Language) - Safety
*Use transactions when performing multiple related updates.*

**Example: Moving a user to a new unit safely:**
```sql
BEGIN;

-- 1. Vacate old unit
UPDATE units SET status = 'Vacant', beneficiary_id = NULL WHERE id = 'OLD_UNIT_ID';

-- 2. Occupy new unit
UPDATE units SET status = 'Allotted', beneficiary_id = 'BEN_ID' WHERE id = 'NEW_UNIT_ID';

-- 3. Update beneficiary record
UPDATE beneficiaries SET unit_id = 'NEW_UNIT_ID' WHERE id = 'BEN_ID';

COMMIT;
-- If any error occurs before COMMIT, run ROLLBACK; to undo everything.
```

---

## 4. Disaster Recovery (Backup & Restore)

### Create a Backup (Dump)
Run this from your **host machine terminal** (not inside sql shell):
```bash
docker exec -t housing-manager-postgres-1 pg_dumpall -c -U admin > backup_$(date +%F).sql
```

### Restore from Backup
1. Stop the application container to prevent writes.
2. Run:
```bash
cat backup_2024-05-21.sql | docker exec -i housing-manager-postgres-1 psql -U admin -d housing_db
```
