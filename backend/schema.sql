
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. SYSTEM CONFIGURATION
CREATE TABLE IF NOT EXISTS system_config (
    id VARCHAR(50) PRIMARY KEY, -- Usually 'GLOBAL'
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. PRINT TEMPLATES
CREATE TABLE IF NOT EXISTS templates (
    id VARCHAR(50) PRIMARY KEY, -- e.g. 'Challan', 'NOC'
    name VARCHAR(100) NOT NULL,
    html TEXT NOT NULL,
    css TEXT NOT NULL,
    logo_url TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. USERS (RBAC)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    is_blocked BOOLEAN DEFAULT FALSE,
    failed_login_attempts INTEGER DEFAULT 0,
    blocked_ip VARCHAR(50),
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. PROJECTS
CREATE TABLE IF NOT EXISTS projects (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    address TEXT,
    city VARCHAR(100),
    pincode VARCHAR(20),
    total_units INTEGER DEFAULT 0,
    scheme_type VARCHAR(100),
    logo_url TEXT,
    contact_person_name VARCHAR(100),
    contact_person_phone VARCHAR(20),
    num_buildings INTEGER DEFAULT 0,
    society_deposit_rate DECIMAL(15,2) DEFAULT 0,
    challan_amount DECIMAL(15,2) DEFAULT 0,
    challan_deadline_days INTEGER DEFAULT 15,
    security_deposit DECIMAL(15,2) DEFAULT 0,
    only_flat_cost DECIMAL(15,2) DEFAULT 0,
    installments JSONB DEFAULT '[]'::jsonb
);

-- 5. BUILDINGS
CREATE TABLE IF NOT EXISTS buildings (
    id VARCHAR(50) PRIMARY KEY,
    project_id VARCHAR(50) REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    floors INTEGER DEFAULT 1,
    units_per_floor INTEGER DEFAULT 4,
    water_deposit_rate DECIMAL(15,2) DEFAULT 0,
    electric_deposit_rate DECIMAL(15,2) DEFAULT 0,
    total_flat_cost_to_collect DECIMAL(15,2) DEFAULT 0,
    floor_flat_map JSONB DEFAULT '[]'::jsonb
);

-- 6. UNITS
CREATE TABLE IF NOT EXISTS units (
    id VARCHAR(50) PRIMARY KEY,
    project_id VARCHAR(50) REFERENCES projects(id) ON DELETE CASCADE,
    building_id VARCHAR(50) REFERENCES buildings(id) ON DELETE CASCADE,
    building_name VARCHAR(50),
    floor INTEGER NOT NULL,
    flat_number VARCHAR(20) NOT NULL,
    carpet_area DECIMAL(10,2),
    cost DECIMAL(15,2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'Vacant',
    beneficiary_id VARCHAR(50)
);

-- 7. BENEFICIARIES (The Master Ledger)
CREATE TABLE IF NOT EXISTS beneficiaries (
    id VARCHAR(50) PRIMARY KEY,
    application_number VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    contact_number VARCHAR(20),
    address TEXT,
    alternate_contact_numbers TEXT[],
    virtual_account_id VARCHAR(50) UNIQUE,
    unit_id VARCHAR(50),
    status VARCHAR(50) DEFAULT 'Lottery Winner',
    
    -- Financial Aggregates
    paid_amount DECIMAL(15,2) DEFAULT 0,
    share_paid DECIMAL(15,2) DEFAULT 0,
    water_paid DECIMAL(15,2) DEFAULT 0,
    elec_paid DECIMAL(15,2) DEFAULT 0,
    
    -- Cost Snapshots
    total_cost DECIMAL(15,2) DEFAULT 0,
    water_deposit_amt DECIMAL(15,2) DEFAULT 0,
    electric_deposit_amt DECIMAL(15,2) DEFAULT 0,
    society_deposit_amt DECIMAL(15,2) DEFAULT 0,

    -- Location Details
    project VARCHAR(255),
    building VARCHAR(50),
    flat_number VARCHAR(20),
    floor INTEGER,
    carpet_area DECIMAL(10,2),

    -- Workflow Flags
    registration_ready BOOLEAN DEFAULT FALSE,
    water_deposit_paid BOOLEAN DEFAULT FALSE,
    electric_meter_deposit_paid BOOLEAN DEFAULT FALSE,
    society_deposit_paid BOOLEAN DEFAULT FALSE,
    agreement_executed BOOLEAN DEFAULT FALSE,
    bank_noc_uploaded BOOLEAN DEFAULT FALSE,
    bank_sanction_letter_uploaded BOOLEAN DEFAULT FALSE,

    -- Document Printing Metadata
    challan_print_date TIMESTAMP,
    allotment_print_date TIMESTAMP,
    possession_print_date TIMESTAMP,
    
    challan_first_print_date TIMESTAMP,
    challan_print_count INTEGER DEFAULT 0,
    allotment_first_print_date TIMESTAMP,
    allotment_print_count INTEGER DEFAULT 0,
    noc_first_print_date TIMESTAMP,
    noc_print_count INTEGER DEFAULT 0,
    possession_first_print_date TIMESTAMP,
    possession_print_count INTEGER DEFAULT 0,
    water_receipt_first_print_date TIMESTAMP,
    water_receipt_print_count INTEGER DEFAULT 0,
    elec_receipt_first_print_date TIMESTAMP,
    elec_receipt_print_count INTEGER DEFAULT 0,
    receipt_first_print_date TIMESTAMP,
    receipt_print_count INTEGER DEFAULT 0,
    demand_notice_first_print_date TIMESTAMP,
    demand_notice_print_count INTEGER DEFAULT 0,

    -- Bank & Loan Details
    bank_name VARCHAR(255),
    bank_branch VARCHAR(255),
    loan_account_number VARCHAR(100),
    amount_received_from_bank DECIMAL(15,2) DEFAULT 0,
    allotment_date TIMESTAMP,
    noc_date TIMESTAMP,
    loan_mode VARCHAR(50),
    roi DECIMAL(5,2),
    loan_tenure_years INTEGER,
    emi_amount DECIMAL(15,2),

    -- Legal & Registration
    reg_agreement_number VARCHAR(100),
    reg_applicant_approached_date DATE,
    reg_advance_payment_amt DECIMAL(15,2),
    reg_advance_payment_date DATE,
    reg_draft_prepared_date DATE,
    reg_draft_received_date DATE, -- New
    reg_signed_draft_handover_date DATE, -- New
    reg_signed_copy_received_date DATE,
    reg_final_payment_amt DECIMAL(15,2),
    reg_final_payment_date DATE,
    reg_agreement_reg_date DATE,
    reg_agreement_scan_uploaded BOOLEAN DEFAULT FALSE,
    reg_handover_dept_date DATE,
    reg_handover_type VARCHAR(50),

    -- Society Details
    is_society_member BOOLEAN DEFAULT FALSE,
    society_utr VARCHAR(100),
    society_registration_amount DECIMAL(15,2),
    society_registration_date DATE,
    society_payment_mode VARCHAR(50),
    society_remarks TEXT,

    -- Termination & Refund
    termination_date TIMESTAMP,
    termination_reason VARCHAR(255),
    cancellation_notes TEXT,
    penalty_amount DECIMAL(15,2) DEFAULT 0,
    beneficiary_refund_amount DECIMAL(15,2) DEFAULT 0,
    bank_refund_amount DECIMAL(15,2) DEFAULT 0,
    refund_approved_by_dept BOOLEAN DEFAULT FALSE,
    refund_processed BOOLEAN DEFAULT FALSE,
    refund_transaction_id VARCHAR(100),
    total_amount_refunded DECIMAL(15,2) DEFAULT 0,
    refund_batch_number VARCHAR(50),
    refund_bank_remarks TEXT,
    refund_processed_date TIMESTAMP,

    -- Handover
    handover_date TIMESTAMP,
    handover_staff VARCHAR(100),
    key_received_consent BOOLEAN DEFAULT FALSE,
    key_retrieval_date TIMESTAMP,
    rejection_reason TEXT,
    handover_visual_doc_checked_by VARCHAR(100),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(100) PRIMARY KEY,
    beneficiary_id VARCHAR(50) REFERENCES beneficiaries(id) ON DELETE CASCADE,
    virtual_account_id VARCHAR(50),
    account_id VARCHAR(50),
    transaction_id VARCHAR(100),
    type VARCHAR(50),
    amount DECIMAL(15,2) NOT NULL,
    date DATE,
    time VARCHAR(20),
    status VARCHAR(50) DEFAULT 'Verified',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. AUDIT LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(50) PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_id VARCHAR(50),
    user_name VARCHAR(100),
    category VARCHAR(50),
    action VARCHAR(100),
    details TEXT
);

-- Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_ben_app_no ON beneficiaries(application_number);
CREATE INDEX IF NOT EXISTS idx_ben_vid ON beneficiaries(virtual_account_id);
CREATE INDEX IF NOT EXISTS idx_units_proj ON units(project_id);
CREATE INDEX IF NOT EXISTS idx_pay_ben ON payments(beneficiary_id);
