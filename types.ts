
export type UserRole = 'Admin' | 'Staff' | 'Dashboard' | 'Key Handover' | 'Legal';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  username: string; // Replaces phoneNumber
  password?: string; // Plaintext for mock, hashed in production
  isActive: boolean;
  failedLoginAttempts?: number;
  isBlocked?: boolean;
  blockedIp?: string;
  lastLogin?: string;
}

export type AuditCategory = 'Infrastructure' | 'Financial' | 'Legal' | 'Communication' | 'Security';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  category: AuditCategory;
  action: string;
  details: string;
}

export enum BeneficiaryStatus {
  LotteryWinner = 'Lottery Winner',
  DocumentVerification = 'Document Verification',
  PaymentPending = 'Payment Pending',
  LegalClearance = 'Legal Clearance',
  ReadyForHandover = 'Ready For Handover',
  PossessionGiven = 'Possession Given',
  Rejected = 'Rejected',
  Withdrawn = 'Withdrawn',
  WaitingList = 'Waiting List',
  KeyReturned = 'Key Returned'
}

export enum UnitStatus {
  Vacant = 'Vacant',
  Allotted = 'Allotted',
  PossessionGiven = 'Possession Given',
  Reserved = 'Reserved',
  Inactive = 'Inactive'
}

export type PaymentType = 'Share' | 'WaterDeposit' | 'ElectricDeposit' | 'SocietyFee';

export type DocType = 'Challan' | 'Allotment' | 'Possession' | 'NOC' | 'Receipt' | 'DepositReceipt' | 'KeyHandover' | 'ConsentForm' | 'RefundRequest' | 'ProjectReport' | 'DemandNotice' | 'WaterReceipt' | 'ElecReceipt';

export interface PrintTemplate {
  id: DocType;
  name: string;
  html: string;
  css: string;
  logoUrl?: string;
}

export interface BrandingConfig {
  primaryColor: string;
  clientLogo?: string;
  appTitle?: string;
  appSubtitle?: string;
  appVersion?: string;
  loginHeader: string;
  loginSubheader: string;
  loginFooter: string;
  fontFamily: 'Inter' | 'Roboto' | 'Open Sans' | 'Lato' | 'Libre Baskerville' | 'Hind Madurai';
  baseFontSize: 'standard' | 'large' | 'extra-large';
}

export interface SystemConfig {
  schemeTypes: string[];
  paymentModes: string[];
  handoverProtocols: string[];
  terminationReasons: string[];
  branding: BrandingConfig;
}

export interface Project {
  id: string;
  name: string;
  address: string;
  city: string;
  pincode: string;
  totalUnits: number;
  schemeType: string;
  logoUrl?: string;
  contactPersonName: string;
  contactPersonPhone: string;
  numBuildings: number;
  societyDepositRate?: number;
  challanAmount?: number;
  challanDeadlineDays: number;
  securityDeposit?: number; // New Field
  onlyFlatCost?: number; // New Field: Security + Challan + Installments (Base Flat Cost)
  installments?: { amount: number, deadlineDays: number }[];
}

export interface Building {
  id: string;
  projectId: string;
  name: string;
  floors: number;
  unitsPerFloor: number;
  waterDepositRate?: number;
  electricDepositRate?: number;
  totalFlatCostToCollect?: number; // New Field: Only Flat Cost + Water + Elec
  floorFlatMap?: string[]; // Array of comma separated flat numbers per floor
}

export interface Unit {
  id: string;
  projectId: string;
  buildingId: string;
  buildingName: string;
  floor: number;
  flatNumber: string; 
  carpetArea: number;
  status: UnitStatus;
  beneficiaryId?: string;
  cost: number;
}

export interface PaymentRecord {
  id: string;
  beneficiaryId: string;
  virtualAccountId: string;
  type: PaymentType;
  amount: number;
  date: string;
  time?: string;
  transactionId: string; 
  status: 'Pending' | 'Verified';
  remarks?: string;
  accountId?: string;
}

export interface Beneficiary {
  id: string;
  applicationNumber: string;
  name: string;
  contactNumber: string;
  address?: string; // Added correspondence address
  alternateContactNumbers?: string[];
  virtualAccountId: string; 
  unitId: string; 
  status: BeneficiaryStatus;
  
  paidAmount: number;
  sharePaid: number;      
  waterPaid: number;      
  elecPaid: number;       
  
  totalCost: number;      
  waterDepositAmt: number;
  electricDepositAmt: number;
  societyDepositAmt: number; 

  project: string;
  building: string;
  flatNumber: string;
  floor: number;
  carpetArea: number;
  registrationReady: boolean;
  paymentHistory: PaymentRecord[];

  challanPrintDate?: string;
  allotmentPrintDate?: string;
  possessionPrintDate?: string;

  challanFirstPrintDate?: string;
  challanPrintCount?: number;
  allotmentFirstPrintDate?: string;
  allotmentPrintCount?: number;
  nocFirstPrintDate?: string;
  nocPrintCount?: number;
  possessionFirstPrintDate?: string;
  possessionPrintCount?: number;
  waterReceiptFirstPrintDate?: string;
  waterReceiptPrintCount?: number;
  elecReceiptFirstPrintDate?: string;
  elecReceiptPrintCount?: number;
  receiptFirstPrintDate?: string;
  receiptPrintCount?: number;
  demandNoticeFirstPrintDate?: string;
  demandNoticePrintCount?: number;

  bankName?: string;
  bankBranch?: string;
  loanAccountNumber?: string;
  amountReceivedFromBank?: number; 
  allotmentDate?: string;
  nocDate?: string;

  loanMode?: 'Home Loan' | 'Mortgage Loan';
  roi?: number;
  loanTenureYears?: number;
  emiAmount?: number;

  waterDepositPaid: boolean;
  electricMeterDepositPaid: boolean;
  societyDepositPaid: boolean;
  agreementExecuted: boolean;
  bankNocUploaded: boolean;
  bankSanctionLetterUploaded: boolean;
  
  reg_AgreementNumber?: string;
  reg_ApplicantApproachedDate?: string;
  reg_AdvancePaymentAmt?: number;
  reg_AdvancePaymentDate?: string;
  reg_DraftPreparedDate?: string;
  reg_DraftReceivedDate?: string; // New Step
  reg_SignedDraftHandoverDate?: string; // New Step
  reg_SignedCopyReceivedDate?: string;
  reg_FinalPaymentAmt?: number;
  reg_FinalPaymentDate?: string;
  reg_AgreementRegDate?: string;
  reg_AgreementScanUploaded?: boolean;
  regAgreementDocPath?: string; // NEW: Stores path to the uploaded PDF
  reg_HandoverDeptDate?: string;
  reg_HandoverType?: string;
  
  isSocietyMember?: boolean;
  societyUTR?: string;
  societyRegistrationAmount?: number;
  societyRegistrationDate?: string;
  societyPaymentMode?: string;
  societyRemarks?: string;

  terminationDate?: string;
  terminationReason?: string;
  cancellationNotes?: string;
  penaltyAmount?: number;
  beneficiaryRefundAmount?: number;
  bankRefundAmount?: number;
  refundApprovedByDept?: boolean;
  refundProcessed?: boolean;
  refundTransactionId?: string;
  totalAmountRefunded?: number;
  refundBatchNumber?: string;
  refundBankRemarks?: string;
  refundProcessedDate?: string;

  handoverDate?: string;
  handoverStaff?: string;
  keyReceivedConsent?: boolean;
  keyRetrievalDate?: string;
  rejectionReason?: string;
  
  // Handover New Fields
  handoverVisualDocCheckedBy?: string;
}
