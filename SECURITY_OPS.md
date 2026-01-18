
# Security & Operations Master Manual
**System:** Urban Housing Hub (Production)
**Date:** 2024-05-22
**Classification:** INTERNAL CONFIDENTIAL

---

## Section 1: Security Audit Review

### 1.1 Vulnerability Assessment
| Severity | Component | Issue Identified | Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **HIGH** | `docker-compose.yml` | Default database passwords (`secure_password`) in source control. | **Action:** Use `.env` file for `POSTGRES_PASSWORD`. Do not commit `.env`. |
| **MEDIUM** | `backend/server.js` | `cors()` enables access from ANY domain (*). | **Action:** Restrict CORS to the frontend domain in production. |
| **MEDIUM** | File Upload | No MIME-type validation. Malicious `.exe` could be uploaded. | **Action:** Implemented `fileFilter` in Multer to allow only PDF/JPG/PNG. |
| **LOW** | `App.tsx` | User session stored in `localStorage` (XSS risk). | **Action:** Move to HttpOnly Cookies in v2.0. Current mitigation: Strict Content Security Policy (CSP). |

### 1.2 Infrastructure Hardening Status
*   [x] **Database Isolation:** Postgres is not exposed to the public internet (internal Docker network only).
*   [x] **Reverse Proxy:** Nginx is configured to strip backend headers and serve static assets securely.
*   [x] **Audit Trail:** Every write operation is logged to the `audit_logs` table (Immutable Ledger).

---

## Section 2: Disaster Recovery (Simulation & Protocol)

### Scenario: "The Red Friday Event"
**Simulation:** The PostgreSQL database container has corrupted due to a storage failure, and the volume data is lost.

### Recovery Protocol (RPO: 24 Hours, RTO: 15 Minutes)

#### Step 1: Assess Damage & Stop Services
```bash
# Stop the bleeding
docker-compose down
```

#### Step 2: Locate Last Valid Backup
The `backup` sidecar container automatically saves dumps to `./backups`.
```bash
ls -l ./backups
# Identify the latest file, e.g., backup_2024-05-21_12-00-00.sql
```

#### Step 3: Spin Up Fresh Database
Start only the database service to prepare for ingestion.
```bash
docker-compose up -d postgres
# Wait 10 seconds for "database system is ready to accept connections"
```

#### Step 4: Hydrate Data (The Restoration)
Inject the SQL dump into the fresh container.
```bash
cat ./backups/backup_2024-05-21_12-00-00.sql | docker exec -i housing-manager-postgres-1 psql -U admin -d housing_db
```

#### Step 5: Restart Full Stack & Verify
```bash
docker-compose up -d
# Check logs
docker-compose logs -f backend
```
**Verification:** Login as Admin -> Go to "Integrity Diagnostics" tab -> Run "System Scan".

---

## Section 3: Standard Operating Procedure (SOP) for Auditors

**Purpose:** This section guides external auditors (CAG/Financial/Legal) on how to verify data integrity without requiring write access.

### 3.1 Establishing Chain of Custody
1.  **Login:** Use the dedicated `auditor` credentials (read-only role).
2.  **Navigate:** Go to **Admin Module** > **Global Audit**.
3.  **Verify:** The `audit_logs` table records cannot be modified via the UI. Check for gaps in `Timestamp`.

### 3.2 Financial Reconciliation Verification
1.  **Navigate:** Go to **Finance Module**.
2.  **Action:** Click **Download All Finance Data**.
3.  **Procedure:**
    *   Compare `UTR` (Unique Transaction Reference) column against the Bank Statement provided by the Treasury.
    *   Verify that `Total Collected` in Dashboard matches the sum of the CSV.

### 3.3 Beneficiary Status Validation
1.  **Navigate:** Go to **Beneficiary List**.
2.  **Filter:** Select Status "Possession Given".
3.  **Random Sampling:** Select 5 random beneficiaries.
4.  **Evidence Check:**
    *   Does `Handover Date` exist?
    *   Is `Possession Letter` generated?
    *   Is `Society Registration` marked complete?

### 3.4 Key Control Protocols
*   **Physical Keys:** Only released after the system status is `ReadyForHandover` (Green Lock).
*   **Override:** Only `Admin` role can force a handover status update. This action triggers a `Security` alert in the audit log.

---

## Section 4: Resource & Stability Monitoring (Recommended)

**Purpose:** Perform real-time sanity checks on Memory and CPU usage under production workloads to prevent outages (Choking).

### 4.1 Live Resource Stream
Execute the following command on the production server to view live metrics:

```bash
docker stats
```

### 4.2 Interpreting the Dashboard

| Metric | Healthy Threshold | Warning Sign | Action Required |
| :--- | :--- | :--- | :--- |
| **CPU %** | `< 50%` (Idle) <br> `< 150%` (Load) | Sustained `> 180%` for 5+ mins | Check for stuck Node.js loops or heavy database queries. |
| **MEM USAGE** | `backend`: < 500MB <br> `postgres`: < 1GB | `backend`: Growing steadily without drop (Leak) | Restart container (`docker-compose restart backend`). |
| **NET I/O** | Variable | Sudden spike without user activity | Check for DDoS or unauthorized data exfiltration. |
| **PIDS** | Stable | Exponential growth | Possible "Fork Bomb" or unclosed connections. |

### 4.3 Automated Health Checks
The `docker-compose.yml` includes a native health check for the database:
```yaml
healthcheck:
  test: ["CMD-SHELL", "pg_isready -U admin -d housing_db"]
  interval: 5s
  timeout: 5s
  retries: 5
```
*   **Status:** Run `docker ps`. If the database status is `unhealthy`, the backend will not start.
*   **Fix:** Check volume permissions or disk space (`df -h`).

---

**End of Document**
*Approved by: Senior System Architect*
