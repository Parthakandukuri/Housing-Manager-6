
import express from 'express';
import cors from 'cors';
import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// --- SECURITY MIDDLEWARE ---

// 1. CORS Hardening (Production Logic)
const allowedOrigins = [process.env.FRONTEND_URL || 'http://localhost'];
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests) or if matches allowlist
        if (!origin || allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== 'production') {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS Policy'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// 2. HTTP Security Headers
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
});

app.use(express.json({ limit: '50mb' })); 

// File Upload Configuration (Multer) with SECURITY FILTERS
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = file.fieldname + '-' + uniqueSuffix + ext;
    cb(null, safeName)
  }
});

// 3. File Type Validation
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error('Security Block: Only Images (JPG/PNG) and PDFs are allowed.'));
    }
};

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit
    fileFilter: fileFilter
});

// Serve Uploaded Files securely
app.use('/uploads', express.static(uploadDir));

// --- PRODUCTION SECURITY CHECK ---
if (!process.env.POSTGRES_PASSWORD && process.env.NODE_ENV === 'production') {
    console.error("FATAL: POSTGRES_PASSWORD environment variable is missing.");
    process.exit(1);
}

// Database Configuration
const pool = new pg.Pool({
    user: process.env.POSTGRES_USER || 'admin',
    host: process.env.DB_HOST || 'postgres',
    database: process.env.POSTGRES_DB || 'housing_db',
    password: process.env.POSTGRES_PASSWORD || 'secure_password',
    port: 5432,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    max: 20
});

pool.on('error', (err) => console.error('Unexpected error on idle DB client', err));

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Database Initialization & Schema Migration
const initDB = async () => {
    let retries = 15;
    while (retries) {
        try {
            const client = await pool.connect();
            console.log("Database Connected Successfully.");
            
            // 1. Core Schema
            try {
                const potentialPaths = [
                    path.join(__dirname, 'backend', 'schema.sql'), 
                    path.join(__dirname, 'schema.sql'),            
                    path.join(process.cwd(), 'backend', 'schema.sql'),
                    path.join(process.cwd(), 'schema.sql')
                ];
                let schemaSql = '';
                for (const p of potentialPaths) {
                    if (fs.existsSync(p)) {
                        console.log(`Loading schema from: ${p}`);
                        schemaSql = fs.readFileSync(p, 'utf8');
                        break;
                    }
                }
                if (schemaSql) {
                    await client.query(schemaSql);
                    console.log("Database Schema Verified.");
                }
            } catch (schemaErr) { console.error("Schema execution error:", schemaErr); }

            // 2. Enterprise Schema Migrations (Self-Healing)
            try {
                // Add reg_agreement_doc_path if missing
                await client.query(`
                    DO $$ 
                    BEGIN 
                        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='beneficiaries' AND column_name='reg_agreement_doc_path') THEN 
                            ALTER TABLE beneficiaries ADD COLUMN reg_agreement_doc_path TEXT; 
                        END IF;
                    END $$;
                `);
                console.log("Schema Migration: Verified column 'reg_agreement_doc_path'.");
            } catch (migErr) { console.error("Migration error:", migErr); }

            // 3. Seed Admin
            try {
                const userCheck = await client.query('SELECT count(*) FROM users');
                if (parseInt(userCheck.rows[0].count) === 0) {
                    const salt = await bcrypt.genSalt(10);
                    const seedPass = process.env.INITIAL_ADMIN_PASS || 'password';
                    const hashedPwd = await bcrypt.hash(seedPass, salt); 
                    await client.query(
                        `INSERT INTO users (id, name, username, password, role, is_active) 
                         VALUES ('U-ADMIN-001', 'System Administrator', 'admin', $1, 'Admin', true)`,
                        [hashedPwd]
                    );
                    console.log(`Default Admin created.`);
                }
            } catch (seedErr) { console.error("Seeding error:", seedErr); }

            client.release();
            break;
        } catch (err) {
            console.log(`Database connection failed. Retrying in 5s... (${retries} left)`);
            retries -= 1;
            await new Promise(res => setTimeout(res, 5000));
        }
    }
};

initDB();

// --- API ENDPOINTS ---

// 1. AI Intelligence Endpoint
app.post('/api/ai/query', async (req, res) => {
    try {
        const { prompt, context } = req.body;
        if (!process.env.API_KEY) {
            return res.status(503).json({ answer: "AI Service Unavailable: API Key not configured." });
        }

        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Context: You are an AI Assistant for the PCMC Urban Housing Department. 
            Data Context: ${JSON.stringify(context).substring(0, 10000)}
            
            User Question: ${prompt}
            
            Answer concisely and professionally.`,
        });

        res.json({ answer: response.text });
    } catch (error) {
        console.error("AI Error:", error);
        res.status(500).json({ answer: "I encountered an error processing your request." });
    }
});

// 2. Secure File Upload Endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded or invalid file type.' });
    }
    // Return the relative path to access the file
    res.json({ 
        success: true, 
        filename: req.file.filename,
        path: `/uploads/${req.file.filename}`
    });
});

// Auth
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM users WHERE lower(username) = lower($1)', [username]);
        const user = result.rows[0];

        if (!user) return res.status(401).json({ message: 'User not found' });
        if (user.is_blocked) return res.status(403).json({ message: 'Account Blocked' });
        
        const isMatch = await bcrypt.compare(password, user.password);
        
        if (!isMatch) {
            await pool.query('UPDATE users SET failed_login_attempts = failed_login_attempts + 1 WHERE id = $1', [user.id]);
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        await pool.query('UPDATE users SET failed_login_attempts = 0, last_login = NOW() WHERE id = $1', [user.id]);
        
        const frontendUser = {
            id: user.id,
            name: user.name,
            role: user.role,
            username: user.username,
            isActive: user.is_active,
            failedLoginAttempts: 0,
            isBlocked: false
        };
        res.json(frontendUser);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

// --- OPTIMIZED BENEFICIARIES ENDPOINT (Prevents Choking) ---
app.get('/api/beneficiaries', async (req, res) => {
    try {
        // High-Performance Query: Joins payments and aggregates them in DB
        // Reduces payload size and server memory usage dramatically
        const query = `
            SELECT 
                b.*,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'id', p.id,
                            'beneficiaryId', p.beneficiary_id,
                            'virtualAccountId', p.virtual_account_id,
                            'accountId', p.account_id,
                            'transactionId', p.transaction_id,
                            'type', p.type,
                            'amount', p.amount,
                            'date', p.date,
                            'time', p.time,
                            'status', p.status,
                            'remarks', p.remarks
                        ) ORDER BY p.date DESC
                    ) FILTER (WHERE p.id IS NOT NULL), 
                    '[]'
                ) as payment_history
            FROM beneficiaries b
            LEFT JOIN payments p ON b.id = p.beneficiary_id
            GROUP BY b.id
        `;
        
        const result = await pool.query(query);
        
        // Lightweight mapping to ensure types (decimals are strings in pg)
        const beneficiaries = result.rows.map(b => ({
            id: b.id, applicationNumber: b.application_number, name: b.name, contactNumber: b.contact_number,
            address: b.address, alternateContactNumbers: b.alternate_contact_numbers, virtualAccountId: b.virtual_account_id,
            unitId: b.unit_id, status: b.status,
            
            paidAmount: parseFloat(b.share_paid) + parseFloat(b.water_paid) + parseFloat(b.elec_paid),
            sharePaid: parseFloat(b.share_paid), 
            waterPaid: parseFloat(b.water_paid), 
            elecPaid: parseFloat(b.elec_paid),
            
            totalCost: parseFloat(b.total_cost), waterDepositAmt: parseFloat(b.water_deposit_amt), electricDepositAmt: parseFloat(b.electric_deposit_amt), societyDepositAmt: parseFloat(b.society_deposit_amt),
            project: b.project, building: b.building, flatNumber: b.flat_number, floor: b.floor, carpetArea: parseFloat(b.carpet_area),
            registrationReady: b.registration_ready, waterDepositPaid: b.water_deposit_paid, electricMeterDepositPaid: b.electric_meter_deposit_paid, societyDepositPaid: b.society_deposit_paid,
            agreementExecuted: b.agreement_executed, bankNocUploaded: b.bank_noc_uploaded, bankSanctionLetterUploaded: b.bank_sanction_letter_uploaded,
            
            challanPrintDate: b.challan_print_date, allotmentPrintDate: b.allotment_print_date, possessionPrintDate: b.possession_print_date,
            challanFirstPrintDate: b.challan_first_print_date, challanPrintCount: b.challan_print_count,
            allotmentFirstPrintDate: b.allotment_first_print_date, allotmentPrintCount: b.allotment_print_count,
            nocFirstPrintDate: b.noc_first_print_date, nocPrintCount: b.noc_print_count,
            possessionFirstPrintDate: b.possession_first_print_date, possessionPrintCount: b.possession_print_count,
            waterReceiptFirstPrintDate: b.water_receipt_first_print_date, waterReceiptPrintCount: b.water_receipt_print_count,
            elecReceiptFirstPrintDate: b.elec_receipt_first_print_date, elecReceiptPrintCount: b.elec_receipt_print_count,
            receiptFirstPrintDate: b.receipt_first_print_date, receiptPrintCount: b.receipt_print_count,
            demandNoticeFirstPrintDate: b.demand_notice_first_print_date, demandNoticePrintCount: b.demand_notice_print_count,

            bankName: b.bank_name, bankBranch: b.bank_branch, loanAccountNumber: b.loan_account_number, amountReceivedFromBank: parseFloat(b.amount_received_from_bank),
            allotmentDate: b.allotment_date, nocDate: b.noc_date, loanMode: b.loan_mode, roi: parseFloat(b.roi), loanTenureYears: b.loan_tenure_years, emiAmount: parseFloat(b.emi_amount),

            reg_AgreementNumber: b.reg_agreement_number, reg_ApplicantApproachedDate: b.reg_applicant_approached_date,
            reg_AdvancePaymentAmt: parseFloat(b.reg_advance_payment_amt), reg_AdvancePaymentDate: b.reg_advance_payment_date,
            reg_DraftPreparedDate: b.reg_draft_prepared_date, reg_SignedCopyReceivedDate: b.reg_signed_copy_received_date,
            reg_FinalPaymentAmt: parseFloat(b.reg_final_payment_amt), reg_FinalPaymentDate: b.reg_final_payment_date,
            reg_AgreementRegDate: b.reg_agreement_reg_date, reg_AgreementScanUploaded: b.reg_agreement_scan_uploaded,
            regAgreementDocPath: b.reg_agreement_doc_path, // Added mapped field
            reg_HandoverDeptDate: b.reg_handover_dept_date, reg_HandoverType: b.reg_handover_type,
            reg_DraftReceivedDate: b.reg_draft_received_date, reg_SignedDraftHandoverDate: b.reg_signed_draft_handover_date,

            isSocietyMember: b.is_society_member, societyUTR: b.society_utr, societyRegistrationAmount: parseFloat(b.society_registration_amount),
            societyRegistrationDate: b.society_registration_date, societyPaymentMode: b.society_payment_mode, societyRemarks: b.society_remarks,

            terminationDate: b.termination_date, terminationReason: b.termination_reason, cancellationNotes: b.cancellation_notes,
            penaltyAmount: parseFloat(b.penalty_amount), beneficiaryRefundAmount: parseFloat(b.beneficiary_refund_amount), bankRefundAmount: parseFloat(b.bank_refund_amount),
            refundApprovedByDept: b.refund_approved_by_dept, refundProcessed: b.refund_processed, refundTransactionId: b.refund_transaction_id,
            totalAmountRefunded: parseFloat(b.total_amount_refunded), refundBatchNumber: b.refund_batch_number, refundBankRemarks: b.refund_bank_remarks,
            refundProcessedDate: b.refund_processed_date,

            handoverDate: b.handover_date, handoverStaff: b.handover_staff, keyReceivedConsent: b.key_received_consent, keyRetrievalDate: b.key_retrieval_date, rejectionReason: b.rejection_reason,
            handoverVisualDocCheckedBy: b.handover_visual_doc_checked_by,
            
            // Map the aggregated JSON directly
            paymentHistory: b.payment_history.map(p => ({
                ...p,
                amount: parseFloat(p.amount)
            }))
        }));
        res.json(beneficiaries);
    } catch (e) { console.error(e); res.status(500).json({error: e.message}); }
});

app.post('/api/beneficiaries', async (req, res) => {
    const b = req.body;
    try {
        await pool.query(
            `INSERT INTO beneficiaries (
                id, application_number, name, contact_number, address, virtual_account_id, unit_id, status,
                share_paid, water_paid, elec_paid,
                total_cost, water_deposit_amt, electric_deposit_amt, society_deposit_amt,
                project, building, flat_number, floor, carpet_area,
                registration_ready, water_deposit_paid, electric_meter_deposit_paid, society_deposit_paid,
                agreement_executed, bank_noc_uploaded, bank_sanction_letter_uploaded,
                reg_draft_received_date, reg_signed_draft_handover_date, handover_visual_doc_checked_by, reg_agreement_doc_path
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8,
                $9, $10, $11,
                $12, $13, $14, $15,
                $16, $17, $18, $19, $20,
                $21, $22, $23, $24,
                $25, $26, $27,
                $28, $29, $30, $31
            )`,
            [
                b.id, b.applicationNumber, b.name, b.contactNumber, b.address, b.virtualAccountId, b.unitId, b.status,
                b.sharePaid, b.waterPaid, b.elecPaid,
                b.totalCost, b.waterDepositAmt, b.electricDepositAmt, b.societyDepositAmt,
                b.project, b.building, b.flatNumber, b.floor, b.carpetArea,
                b.registrationReady, b.waterDepositPaid, b.electricMeterDepositPaid, b.societyDepositPaid,
                b.agreementExecuted, b.bankNocUploaded, b.bankSanctionLetterUploaded,
                b.reg_DraftReceivedDate, b.reg_SignedDraftHandoverDate, b.handoverVisualDocCheckedBy, b.regAgreementDocPath
            ]
        );
        res.json(b);
    } catch (e) { console.error(e); res.status(500).json({error: e.message}); }
});

app.put('/api/beneficiaries/:id', async (req, res) => {
    const b = req.body;
    try {
        await pool.query(
            `UPDATE beneficiaries SET 
             name=$1, contact_number=$2, address=$3, status=$4, unit_id=$5,
             share_paid=$6, water_paid=$7, elec_paid=$8,
             water_deposit_paid=$9, electric_meter_deposit_paid=$10, society_deposit_paid=$11,
             agreement_executed=$12, bank_noc_uploaded=$13, bank_sanction_letter_uploaded=$14,
             challan_print_date=$15, allotment_print_date=$16, possession_print_date=$17,
             challan_print_count=$18, allotment_print_count=$19, noc_print_count=$20, possession_print_count=$21,
             demand_notice_print_count=$22, receipt_print_count=$23, water_receipt_print_count=$24, elec_receipt_print_count=$25,
             challan_first_print_date=$26, allotment_first_print_date=$27, noc_first_print_date=$28, possession_first_print_date=$29, demand_notice_first_print_date=$30,
             receipt_first_print_date=$31, water_receipt_first_print_date=$32, elec_receipt_first_print_date=$33,
             bank_name=$34, bank_branch=$35, loan_account_number=$36, amount_received_from_bank=$37, noc_date=$38, loan_mode=$39, roi=$40, loan_tenure_years=$41, emi_amount=$42,
             reg_agreement_number=$43, reg_applicant_approached_date=$44, reg_advance_payment_amt=$45, reg_advance_payment_date=$46, reg_draft_prepared_date=$47,
             reg_signed_copy_received_date=$48, reg_final_payment_amt=$49, reg_final_payment_date=$50, reg_agreement_reg_date=$51, reg_agreement_scan_uploaded=$52, reg_handover_dept_date=$53, reg_handover_type=$54,
             is_society_member=$55, society_utr=$56, society_registration_amount=$57, society_registration_date=$58, society_payment_mode=$59, society_remarks=$60,
             termination_date=$61, termination_reason=$62, cancellation_notes=$63, penalty_amount=$64, beneficiary_refund_amount=$65, bank_refund_amount=$66,
             refund_approved_by_dept=$67, refund_processed=$68, refund_batch_number=$69, refund_bank_remarks=$70, refund_processed_date=$71,
             handover_date=$72, handover_staff=$73, key_received_consent=$74,
             reg_draft_received_date=$75, reg_signed_draft_handover_date=$76, handover_visual_doc_checked_by=$77, reg_agreement_doc_path=$78
             WHERE id=$79`,
            [
                b.name, b.contactNumber, b.address, b.status, b.unitId,
                b.sharePaid, b.waterPaid, b.elecPaid,
                b.waterDepositPaid, b.electricMeterDepositPaid, b.societyDepositPaid,
                b.agreementExecuted, b.bankNocUploaded, b.bankSanctionLetterUploaded,
                b.challanPrintDate, b.allotmentPrintDate, b.possessionPrintDate,
                b.challanPrintCount, b.allotmentPrintCount, b.nocPrintCount, b.possessionPrintCount,
                b.demandNoticePrintCount, b.receiptPrintCount, b.waterReceiptPrintCount, b.elecReceiptPrintCount,
                b.challanFirstPrintDate, b.allotmentFirstPrintDate, b.nocFirstPrintDate, b.possessionFirstPrintDate, b.demandNoticeFirstPrintDate,
                b.receiptFirstPrintDate, b.waterReceiptFirstPrintDate, b.elecReceiptFirstPrintDate,
                b.bankName, b.bankBranch, b.loanAccountNumber, b.amountReceivedFromBank, b.nocDate, b.loanMode, b.roi, b.loanTenureYears, b.emiAmount,
                b.reg_AgreementNumber, b.reg_ApplicantApproachedDate, b.reg_AdvancePaymentAmt, b.reg_AdvancePaymentDate, b.reg_DraftPreparedDate,
                b.reg_SignedCopyReceivedDate, b.reg_FinalPaymentAmt, b.reg_FinalPaymentDate, b.reg_AgreementRegDate, b.reg_AgreementScanUploaded, b.reg_HandoverDeptDate, b.reg_HandoverType,
                b.isSocietyMember, b.societyUTR, b.societyRegistrationAmount, b.societyRegistrationDate, b.societyPaymentMode, b.societyRemarks,
                b.terminationDate, b.terminationReason, b.cancellationNotes, b.penaltyAmount, b.beneficiaryRefundAmount, b.bankRefundAmount,
                b.refundApprovedByDept, b.refundProcessed, b.refundBatchNumber, b.refundBankRemarks, b.refundProcessedDate,
                b.handoverDate, b.handoverStaff, b.keyReceivedConsent,
                b.reg_DraftReceivedDate, b.reg_SignedDraftHandoverDate, b.handoverVisualDocCheckedBy, b.regAgreementDocPath,
                b.id
            ]
        );

        if (b.paymentHistory && b.paymentHistory.length > 0) {
            for (const p of b.paymentHistory) {
                await pool.query(
                    `INSERT INTO payments (id, beneficiary_id, virtual_account_id, account_id, transaction_id, type, amount, date, time, status, remarks)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                     ON CONFLICT (id) DO NOTHING`,
                    [p.id, b.id, p.virtualAccountId, p.accountId, p.transactionId, p.type, p.amount, p.date, p.time, p.status, p.remarks]
                );
            }
        }

        res.json(b);
    } catch (e) { console.error(e); res.status(500).json({error: e.message}); }
});

app.delete('/api/beneficiaries/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM beneficiaries WHERE id = $1', [req.params.id]);
        res.json({success: true});
    } catch (e) { res.status(500).json({error: e.message}); }
});

// Standard CRUD (Optimized for JSON numeric casting)
app.get('/api/users', async (req, res) => { const r = await pool.query('SELECT * FROM users'); res.json(r.rows); });
app.post('/api/users', async (req, res) => { const u = req.body; const s = await bcrypt.genSalt(10); const h = await bcrypt.hash(u.password, s); await pool.query('INSERT INTO users (id, name, role, username, password, is_active) VALUES ($1, $2, $3, $4, $5, $6)', [u.id, u.name, u.role, u.username, h, u.isActive]); res.json(u); });
app.put('/api/users/:id', async (req, res) => { const u=req.body; if(u.password&&u.password.length<50){const s=await bcrypt.genSalt(10);const h=await bcrypt.hash(u.password,s);await pool.query('UPDATE users SET name=$1,role=$2,username=$3,password=$4,is_active=$5,is_blocked=$6,failed_login_attempts=$7 WHERE id=$8',[u.name,u.role,u.username,h,u.isActive,u.isBlocked,u.failedLoginAttempts,u.id])}else{await pool.query('UPDATE users SET name=$1,role=$2,username=$3,is_active=$4,is_blocked=$5,failed_login_attempts=$6 WHERE id=$7',[u.name,u.role,u.username,u.isActive,u.isBlocked,u.failedLoginAttempts,u.id])} res.json(u); });
app.delete('/api/users/:id', async (req, res) => { await pool.query('DELETE FROM users WHERE id=$1',[req.params.id]); res.json({success:true}); });

app.get('/api/projects', async (req, res) => { const r = await pool.query('SELECT * FROM projects'); res.json(r.rows.map(p => ({...p, societyDepositRate: parseFloat(p.society_deposit_rate), challanAmount: parseFloat(p.challan_amount), securityDeposit: parseFloat(p.security_deposit), onlyFlatCost: parseFloat(p.only_flat_cost)}))); });
app.post('/api/projects', async (req, res) => { const p=req.body; await pool.query(`INSERT INTO projects (id,name,address,city,pincode,total_units,scheme_type,logo_url,contact_person_name,contact_person_phone,num_buildings,society_deposit_rate,challan_amount,challan_deadline_days,installments,security_deposit,only_flat_cost) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,[p.id,p.name,p.address,p.city,p.pincode,p.totalUnits,p.schemeType,p.logoUrl,p.contactPersonName,p.contactPersonPhone,p.numBuildings,p.societyDepositRate,p.challanAmount,p.challanDeadlineDays,JSON.stringify(p.installments),p.securityDeposit||0,p.onlyFlatCost||0]); res.json(p); });
app.put('/api/projects/:id', async (req, res) => { const p=req.body; await pool.query(`UPDATE projects SET name=$1,address=$2,city=$3,pincode=$4,total_units=$5,scheme_type=$6,logo_url=$7,contact_person_name=$8,contact_person_phone=$9,num_buildings=$10,society_deposit_rate=$11,challan_amount=$12,challan_deadline_days=$13,installments=$14,security_deposit=$15,only_flat_cost=$16 WHERE id=$17`,[p.name,p.address,p.city,p.pincode,p.totalUnits,p.schemeType,p.logoUrl,p.contactPersonName,p.contactPersonPhone,p.numBuildings,p.societyDepositRate,p.challanAmount,p.challanDeadlineDays,JSON.stringify(p.installments),p.securityDeposit||0,p.onlyFlatCost||0,p.id]); res.json(p); });
app.delete('/api/projects/:id', async (req, res) => { await pool.query('DELETE FROM projects WHERE id=$1',[req.params.id]); res.json({success:true}); });

app.get('/api/buildings', async (req, res) => { const r = await pool.query('SELECT * FROM buildings'); res.json(r.rows.map(b => ({id:b.id,projectId:b.project_id,name:b.name,floors:b.floors,unitsPerFloor:b.units_per_floor,waterDepositRate:parseFloat(b.water_deposit_rate),electricDepositRate:parseFloat(b.electric_deposit_rate),totalFlatCostToCollect:parseFloat(b.total_flat_cost_to_collect),floorFlatMap:b.floor_flat_map}))); });
app.post('/api/buildings', async (req, res) => { const b=req.body; await pool.query(`INSERT INTO buildings (id,project_id,name,floors,units_per_floor,water_deposit_rate,electric_deposit_rate,total_flat_cost_to_collect,floor_flat_map) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[b.id,b.projectId,b.name,b.floors,b.unitsPerFloor,b.waterDepositRate,b.electricDepositRate,b.totalFlatCostToCollect,JSON.stringify(b.floorFlatMap)]); res.json(b); });
app.put('/api/buildings/:id', async (req, res) => { const b=req.body; await pool.query(`UPDATE buildings SET name=$1,floors=$2,units_per_floor=$3,water_deposit_rate=$4,electric_deposit_rate=$5,total_flat_cost_to_collect=$6,floor_flat_map=$7 WHERE id=$8`,[b.name,b.floors,b.unitsPerFloor,b.waterDepositRate,b.electricDepositRate,b.totalFlatCostToCollect,JSON.stringify(b.floorFlatMap),b.id]); res.json(b); });
app.delete('/api/buildings/:id', async (req, res) => { await pool.query('DELETE FROM buildings WHERE id=$1',[req.params.id]); res.json({success:true}); });

app.get('/api/units', async (req, res) => { const r = await pool.query('SELECT * FROM units'); res.json(r.rows.map(u => ({id:u.id,projectId:u.project_id,buildingId:u.building_id,buildingName:u.building_name,floor:u.floor,flatNumber:u.flat_number,carpetArea:parseFloat(u.carpet_area),cost:parseFloat(u.cost),status:u.status,beneficiaryId:u.beneficiary_id}))); });
app.post('/api/units', async (req, res) => { const u=req.body; await pool.query(`INSERT INTO units (id,project_id,building_id,building_name,floor,flat_number,carpet_area,cost,status,beneficiary_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,[u.id,u.projectId,u.buildingId,u.buildingName,u.floor,u.flatNumber,u.carpetArea,u.cost,u.status,u.beneficiaryId]); res.json(u); });
app.put('/api/units/:id', async (req, res) => { const u=req.body; await pool.query('UPDATE units SET status=$1,beneficiary_id=$2 WHERE id=$3',[u.status,u.beneficiaryId,u.id]); res.json(u); });

app.get('/api/config', async (req, res) => { const r = await pool.query('SELECT config FROM system_config WHERE id=$1', ['GLOBAL']); res.json(r.rows[0]?.config || {}); });
app.put('/api/config', async (req, res) => { await pool.query('INSERT INTO system_config (id, config) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET config=$2', ['GLOBAL', req.body]); res.json(req.body); });
app.get('/api/templates', async (req, res) => { const r = await pool.query('SELECT * FROM templates'); res.json(r.rows); });
app.put('/api/templates/:id', async (req, res) => { await pool.query('INSERT INTO templates (id, name, html, css, logo_url) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO UPDATE SET html=$3, css=$4, logo_url=$5', [req.body.id, req.body.name, req.body.html, req.body.css, req.body.logoUrl]); res.json(req.body); });
app.get('/api/audit', async (req, res) => { const r = await pool.query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 200'); res.json(r.rows); });
app.post('/api/audit', async (req, res) => { await pool.query('INSERT INTO audit_logs (id, timestamp, user_id, user_name, category, action, details) VALUES ($1, $2, $3, $4, $5, $6, $7)', [req.body.id, req.body.timestamp, req.body.userId, req.body.userName, req.body.category, req.body.action, req.body.details]); res.json(req.body); });

app.get('/api/health', (req, res) => res.json({ status: 'UP', timestamp: new Date() }));

process.on('SIGTERM', () => {
    app.close(() => { pool.end(() => { process.exit(0); }); });
});

app.listen(PORT, () => console.log(`Production Server running on port ${PORT}`));
