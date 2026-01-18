import { BrandingConfig, SystemConfig, PrintTemplate } from './types';

export const DEFAULT_BRANDING: BrandingConfig = {
    primaryColor: '#4f46e5', // indigo-600
    clientLogo: 'https://preview.redd.it/t8kg9aix7gcg1.png?width=1055&format=png&auto=webp&s=cdae92c7a60defb0ddd1f0bc3d0858e288500be2',
    loginHeader: 'Urban Housing Hub',
    loginSubheader: 'Digital Governance Layer for Housing Department. Integrated financial, legal, and handover protocols.',
    loginFooter: 'Powered by passionate people & ©Elevate Consultancy',
    fontFamily: 'Inter',
    baseFontSize: 'standard',
    appTitle: 'PCMC Housing Hub',
    appSubtitle: 'Housing Department'
};

export const DEFAULT_CONFIG: SystemConfig = {
    schemeTypes: ['PMAY (Urban)', 'LIG Scheme', 'SRA / Rehabilitation'],
    paymentModes: ['Online', 'Cheque', 'Cash', 'DD', 'Bank Transfer'],
    handoverProtocols: ['Direct Possession', 'Bank Mortgage Chain'],
    terminationReasons: ['Non-payment of installments', 'Applicant withdrawal', 'Verification failed', 'Duplicate allotment'],
    branding: DEFAULT_BRANDING
};

export const MINDMAP_DATA = {
    name: "Housing Dept",
    children: [
        {
            name: "Beneficiary Management",
            children: [
                { name: "Application Scrutiny" },
                { name: "Lottery Allocation" },
                { name: "Eligibility Check" },
                { name: "Document Verification" }
            ]
        },
        {
            name: "Financial Operations",
            children: [
                { name: "Challan Issuance" },
                { name: "Payment Tracking" },
                { name: "Installment Schedules" },
                { name: "Refund Processing" }
            ]
        },
        {
            name: "Legal & Compliance",
            children: [
                { name: "Agreement Execution" },
                { name: "Stamp Duty" },
                { name: "Registration" },
                { name: "NOC Issuance" }
            ]
        },
        {
            name: "Asset Handover",
            children: [
                { name: "Possession Letter" },
                { name: "Key Handover" },
                { name: "Defect Liability" },
                { name: "Society Formation" }
            ]
        }
    ]
};

export const DEFAULT_TEMPLATES: PrintTemplate[] = [
  {
    id: 'Challan',
    name: 'Official Payment Challan',
    html: `<div style="font-family: 'Segoe UI', Tahoma, sans-serif; padding: 20px; border: 1px solid #eee;">
      <div style="text-align: center; margin-bottom: 20px;">
        <div style="margin-bottom: 10px;">{{project_logo}}</div>
        <h1 style="font-size: 22px; margin: 0;">Pimpri Chinchwad Municipal Corporation</h1>
        <h2 style="font-size: 16px; margin: 5px 0;">Housing & Slum Rehabilitation Department</h2>
      </div>
      <div style="text-align: center; margin-bottom: 25px; border-top: 1px solid #000; border-bottom: 1px solid #000; padding: 10px 0;">
        <h3 style="margin: 0; text-transform: uppercase;">Payment Challan / Booking Authorization</h3>
        <p style="margin: 5px 0; font-weight: bold; font-size: 14px;">10% Booking Threshold: {{Booking Amount}}</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr><td style="padding: 8px; border: 1px solid #ddd; width: 30%;">Project Identity</td><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">{{PROJECT NAME}}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;">Allotted Unit</td><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Wing {{building}} - {{flat}} (Floor {{floor}})</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;">Application ID</td><td style="padding: 8px; border: 1px solid #ddd; font-family: monospace;">{{app_no}}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;">Beneficiary Name</td><td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">{{name}}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;">Virtual ID Account</td><td style="padding: 8px; border: 1px solid #ddd; font-family: monospace; color: #444;">{{virtual_acc}}</td></tr>
      </table>
      <div style="background: #f9f9f9; padding: 15px; border-radius: 5px; margin-top: 20px;">
        <p style="font-size: 12px; line-height: 1.6;"><strong>Payment Instructions:</strong> Please use the Virtual Account ID provided above for all NEFT/RTGS transfers. Ensure payment is cleared within 15 working days from the date of issue ({{date}}).</p>
      </div>
    </div>`,
    css: `@page { size: A4; margin: 15mm; }`
  },
  {
    id: 'Allotment',
    name: 'Allotment Letter',
    html: `<div style="font-family: 'Times New Roman', serif; padding: 30px; line-height: 1.5;">
      <div style="text-align: center; margin-bottom: 30px;">
        {{project_logo}}
        <h1 style="font-size: 24px; margin: 0; color: #1a1a1a;">PIMPRI CHINCHWAD MUNICIPAL CORPORATION</h1>
        <h2 style="font-size: 18px; margin: 5px 0;">HOUSING DEPARTMENT</h2>
        <div style="width: 100%; height: 2px; background: #000; margin-top: 10px;"></div>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
        <div style="font-weight: bold;">Ref: PCMC/HOU/ALLOT/{{app_no}}</div>
        <div>Date: {{date}}</div>
      </div>
      <p>To,<br/><strong>Shri/Smt. {{name}}</strong><br/>Address: As per system record<br/>Application No: {{app_no}}</p>
      <h3 style="text-align: center; text-decoration: underline; margin: 30px 0;">Subject: Provisional Letter of Allotment for Project {{project}}</h3>
      <p>Dear Sir/Madam,</p>
      <p>We are pleased to inform you that following the successful verification of your documents and lottery win, you have been provisionally allotted the following unit in project <strong>{{project}}</strong>:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; border: 1px solid #000;">
        <tr><td style="padding: 10px; border: 1px solid #000; width: 40%;"><strong>Unit Reference</strong></td><td style="padding: 10px; border: 1px solid #000;">Flat No. {{flat}}, Wing {{building}}, Floor {{floor}}</td></tr>
        <tr><td style="padding: 10px; border: 1px solid #000;"><strong>Scheme Category</strong></td><td style="padding: 10px; border: 1px solid #000;">{{status}}</td></tr>
        <tr><td style="padding: 10px; border: 1px solid #000;"><strong>Total Allotment Cost</strong></td><td style="padding: 10px; border: 1px solid #000; font-weight: bold;">{{total_cost}}</td></tr>
      </table>
      <p>Please note that this allotment is subject to the payment of the full flat cost and statutory utility deposits. Failure to comply with the payment schedule may lead to automatic cancellation of this allotment.</p>
      <div style="margin-top: 50px; text-align: right;">
        <p><strong>Housing Commissioner</strong></p>
        <p>PCMC, Pune</p>
      </div>
    </div>`,
    css: `@page { size: A4; margin: 20mm; }`
  },
  {
    id: 'Possession',
    name: 'Possession Letter',
    html: `<div style="font-family: 'Segoe UI', sans-serif; padding: 30px; border: 1px solid #000;">
      <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 10px;">
        <h1 style="margin: 0; font-size: 24px;">PIMPRI CHINCHWAD MUNICIPAL CORPORATION</h1>
        <h2 style="margin: 5px 0; font-size: 18px;">HOUSING DEPARTMENT</h2>
        <p style="margin: 5px 0; font-weight: bold;">OFFICIAL POSSESSION AUTHORIZATION</p>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
        <div>Ref No: PCMC/HOU/{{app_no}}/2025</div>
        <div>Date: {{date}}</div>
      </div>
      <p>To,<br/><strong>Shri/Smt. {{name}}</strong><br/>Application No: {{app_no}}<br/>Contact: {{contact}}</p>
      <h3 style="text-align: center; text-decoration: underline; margin: 30px 0;">SUB: HANDOVER OF PHYSICAL POSSESSION</h3>
      <p>Dear Applicant,</p>
      <p>We are pleased to inform you that the administrative and financial verification process for your allotment in project <strong>{{project}}</strong> is now complete. The department has verified that all statutory dues, including the flat cost and utility deposits, have been settled.</p>
      <p>Details of the Allotted Unit are as follows:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
        <tr><td style="padding: 10px; border: 1px solid #000; width: 30%;"><strong>Project Name</strong></td><td style="padding: 10px; border: 1px solid #000;">{{project}}</td></tr>
        <tr><td style="padding: 10px; border: 1px solid #000;"><strong>Building / Wing</strong></td><td style="padding: 10px; border: 1px solid #000;">Wing {{building}}</td></tr>
        <tr><td style="padding: 10px; border: 1px solid #000;"><strong>Flat Number</strong></td><td style="padding: 10px; border: 1px solid #000;">{{flat}}</td></tr>
        <tr><td style="padding: 10px; border: 1px solid #000;"><strong>Floor</strong></td><td style="padding: 10px; border: 1px solid #000;">{{floor}}</td></tr>
      </table>
      <p>You are hereby authorized to take physical possession of the aforementioned unit. This letter serves as your formal entry permit for the project site. Please approach the Project Site Engineer with this letter and valid government-issued identity proof to collect the keys.</p>
      <p style="margin-top: 40px; font-style: italic; font-size: 12px; color: #444;">This is a computer-generated document and does not require a physical signature for initial site entry. Print Timestamp: {{Letter Printed Date and Timestamp}}</p>
      <br/><br/><br/>
      <div style="text-align: right;">
        <p><strong>(Authorized Signatory)</strong></p>
        <p>Housing Commissioner</p>
        <p>Pimpri Chinchwad Municipal Corporation</p>
      </div>
    </div>`,
    css: `@page { size: A4; margin: 20mm; }`
  }
];