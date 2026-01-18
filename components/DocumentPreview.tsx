
import React from 'react';
import { createPortal } from 'react-dom';
import { Beneficiary, PrintTemplate, DocType, Project, Building } from '../types';
import { X, Printer } from 'lucide-react';
import { formatINR, formatDate } from '../utils';

interface DocumentPreviewProps {
    type: DocType;
    data: Beneficiary;
    templates: PrintTemplate[];
    projects: Project[];
    buildings?: Building[]; // Added Building Prop for sync
    onClose: () => void;
}

// Helper function for Number to Words (Indian Format)
const numberToWords = (n: number): string => {
    if (n === 0) return "Zero";
    
    const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
    const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    
    const convertLessThanOneThousand = (num: number): string => {
        let current = "";
        
        if (num >= 100) {
            current += units[Math.floor(num / 100)] + " Hundred ";
            num %= 100;
        }
        
        if (num >= 10 && num < 20) {
            current += teens[num - 10] + " ";
        } else {
            if (num >= 20) {
                current += tens[Math.floor(num / 10)] + " ";
                num %= 10;
            }
            if (num > 0) {
                current += units[num] + " ";
            }
        }
        return current;
    };

    let result = "";
    
    // Crore
    if (n >= 10000000) {
        result += convertLessThanOneThousand(Math.floor(n / 10000000)) + "Crore ";
        n %= 10000000;
    }
    
    // Lakh
    if (n >= 100000) {
        result += convertLessThanOneThousand(Math.floor(n / 100000)) + "Lakh ";
        n %= 100000;
    }
    
    // Thousand
    if (n >= 1000) {
        result += convertLessThanOneThousand(Math.floor(n / 1000)) + "Thousand ";
        n %= 1000;
    }
    
    result += convertLessThanOneThousand(n);
    
    return result.trim() + " Only";
};

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({ type, data, templates, projects, buildings, onClose }) => {
    const template = templates.find(t => t.id === type);
    
    if (!template) {
        return (
            <div className="fixed inset-0 z-[200] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-4">
                <div className="bg-white p-10 rounded-3xl text-center shadow-2xl">
                    <p className="text-rose-500 font-bold mb-4">Template not found for document: {type}</p>
                    <p className="text-slate-400 text-xs mb-6">Please check configuration &gt; templates to ensure "{type}" is defined.</p>
                    <button onClick={onClose} className="px-8 py-3 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest">Close Preview</button>
                </div>
            </div>
        );
    }

    const handlePrint = () => {
        window.print();
    };

    const buildTxnTable = () => {
        if (!data.paymentHistory || data.paymentHistory.length === 0) {
            return '<p style="padding:15px; color:#666; font-style: italic; border: 1px solid #eee; text-align: center;">No transactions found in system audit.</p>';
        }
        let html = '<table style="width:100%; border-collapse: collapse; margin-top: 10px;">';
        html += '<tr style="background:#f8f9fa;"><th style="border:1px solid #ddd; padding:10px; text-align:left;">Date</th><th style="border:1px solid #ddd; padding:10px; text-align:left;">Stage</th><th style="border:1px solid #ddd; padding:10px; text-align:left;">UTR / Ref</th><th style="border:1px solid #ddd; padding:10px; text-align:right;">Amount</th></tr>';
        data.paymentHistory.forEach(pay => {
            html += `<tr>
                <td style="border:1px solid #ddd; padding:10px;">${new Date(pay.date).toLocaleDateString('en-IN')}</td>
                <td style="border:1px solid #ddd; padding:10px;">${pay.type}</td>
                <td style="border:1px solid #ddd; padding:10px; font-family: monospace;">${pay.transactionId}</td>
                <td style="border:1px solid #ddd; padding:10px; text-align:right; font-weight: bold;">${formatINR(pay.amount)}</td>
            </tr>`;
        });
        html += '</table>';
        return html;
    };

    const injectData = (html: string) => {
        let result = html;
        
        // Find project & building data
        const projectData = projects.find(p => p.name === data.project);
        const buildingData = buildings?.find(b => b.projectId === projectData?.id && b.name === data.building);
        
        const projectLogo = projectData?.logoUrl ? `<img src="${projectData.logoUrl}" class="project-logo" style="max-height:80px; object-fit: contain; width: auto; display: inline-block;" />` : '';
        
        // Dynamic Housing Logic from INVENTORY
        // 1. Challan Amount - prefer project configuration
        const booking10Percent = projectData?.challanAmount || (data.totalCost * 0.1);
        
        const securityDeposit = projectData?.securityDeposit || 10000;
        const netBookingPayable = booking10Percent - securityDeposit;
        const dueDate45 = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN');
        const printTimestamp = new Date().toLocaleString('en-IN');
        
        // 2. Utility Deposits - prefer building configuration
        const waterDep = buildingData?.waterDepositRate || data.waterDepositAmt || 0;
        const elecDep = buildingData?.electricDepositRate || data.electricDepositAmt || 0;
        
        const currentPaid = data.sharePaid + data.waterPaid + data.elecPaid;
        const totalStatutory = data.totalCost + waterDep + elecDep;
        const penalty = data.penaltyAmount || 0;
        const netRefund = Math.max(0, currentPaid - penalty);
        const bankRefund = Math.min(netRefund, data.amountReceivedFromBank || 0);
        const benRefund = netRefund - bankRefund;
        
        // Calculate amount in words
        const paidAmtWords = numberToWords(Math.round(currentPaid));

        // Generate Transaction Rows for Receipt
        let txnRowsHtml = '';
        const paymentHistory = data.paymentHistory || [];
        if (paymentHistory.length === 0) {
             txnRowsHtml = '<tr><td colspan="3" style="border: 1px solid #000; padding: 8px; text-align: center;">No transactions found.</td></tr>';
        } else {
            paymentHistory.forEach(pay => {
                txnRowsHtml += `
                    <tr>
                        <td style="border: 1px solid #000; padding: 8px;">${new Date(pay.date).toLocaleDateString('en-IN')}</td>
                        <td style="border: 1px solid #000; padding: 8px; text-align: right;">${formatINR(pay.amount)}</td>
                        <td style="border: 1px solid #000; padding: 8px;">${pay.transactionId}</td>
                    </tr>
                `;
            });
        }

        const replacements: Record<string, string> = {
            // General Placeholders
            '{{name}}': data.name,
            '{{app_no}}': data.applicationNumber,
            '{{status}}': data.status,
            '{{project}}': data.project,
            '{{building}}': data.building,
            '{{flat}}': data.flatNumber,
            '{{floor}}': data.floor.toString(),
            '{{contact}}': data.contactNumber,
            '{{virtual_acc}}': data.virtualAccountId,
            '{{total_cost}}': formatINR(data.totalCost),
            '{{paid_amt}}': formatINR(currentPaid),
            '{{paid_amt_words}}': paidAmtWords,
            '{{balance}}': formatINR(totalStatutory - currentPaid),
            '{{penalty}}': formatINR(penalty),
            '{{net_refund}}': formatINR(netRefund),
            '{{bank_refund}}': formatINR(bankRefund),
            '{{ben_refund}}': formatINR(benRefund),
            '{{date}}': new Date().toLocaleDateString('en-IN'),
            '{{timestamp}}': printTimestamp,
            '{{txn_table}}': buildTxnTable(),
            '{{txn_rows}}': txnRowsHtml,
            '{{txn_count}}': paymentHistory.length.toString(),
            
            // Handover Specific
            '{{handover_date}}': formatDate(data.handoverDate),
            '{{handover_staff}}': data.handoverStaff || 'UNASSIGNED',
            
            // Utility Specific - Synced from Building Config
            '{{water_dep}}': formatINR(waterDep),
            '{{elec_dep}}': formatINR(elecDep),
            
            // New Specific Challan Placeholders - Synced from Project Config
            '{{Booking Amount}}': formatINR(booking10Percent),
            '{{PROJECT NAME}}': data.project,
            '{{Allotted Flat Number}}': `${data.building}-${data.flatNumber}`,
            '{{Application Number}}': data.applicationNumber,
            '{{Applicant NAME}}': data.name,
            '{{Applicant Contact Number}}': data.contactNumber,
            '{{Account Name}}': 'COMMISSIONER, PCMC',
            '{{Account Number}}': data.virtualAccountId,
            '{{Account Type}}': 'Current Account',
            '{{Bank NAME}}': 'ICICI BANK LTD',
            '{{IFSC Code}}': 'ICIC0000039',
            '{{Bank Address}}': 'CHINCHWAD BRANCH, PUNE',
            '{{Total 10% to be paid}}': formatINR(booking10Percent),
            '{{Amount excluding Security Deposit}}': formatINR(netBookingPayable),
            '{{Letter Printed Date and Timestamp}}': printTimestamp,
            '{{45 days from the date of Challan Printed}}': dueDate45,
            
            // Logos
            '{{logo}}': template.logoUrl ? `<img src="${template.logoUrl}" class="print-logo" style="max-height:80px;" />` : '',
            '{{project_logo}}': projectLogo || (template.logoUrl ? `<img src="${template.logoUrl}" class="print-logo" style="max-height:80px;" />` : ''),
            
            // Bank Loan Data
            '{{bank_name}}': data.bankName || 'NOT SPECIFIED',
            '{{BANK_NAME}}': data.bankName || 'NOT SPECIFIED',
            '{{bank_branch}}': data.bankBranch || 'N/A',
            '{{loan_acc}}': data.loanAccountNumber || 'PENDING',
            
            // Legal
            '{{reg_no}}': data.reg_AgreementNumber || 'UNDER PROCESS',
            '{{reg_date}}': data.reg_AgreementRegDate ? new Date(data.reg_AgreementRegDate).toLocaleDateString('en-IN') : 'N/A'
        };

        Object.keys(replacements).forEach(key => {
            result = result.split(key).join(replacements[key]);
        });
        return result;
    };

    // Use React Portal to render the print document at the body level
    // This solves the issue where display:none on #root hides the print content
    return createPortal(
        <div className="fixed inset-0 z-[200] overflow-y-auto bg-slate-900/90 backdrop-blur-xl flex items-center justify-center p-4 md:p-10 preview-modal-root">
            <div className="bg-white w-full max-w-5xl shadow-2xl rounded-[40px] overflow-hidden flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-300 print:shadow-none print:max-h-none print:h-auto print:rounded-none print:w-full print:max-w-none">
                
                {/* Header - HIDE ON PRINT */}
                <div className="bg-slate-50 px-8 py-4 border-b border-slate-100 flex justify-between items-center shrink-0 print:hidden">
                    <div className="flex items-center space-x-3">
                        <div className="p-2 bg-indigo-600 text-white rounded-lg">
                            <Printer size={16} />
                        </div>
                        <h2 className="text-sm font-black text-slate-800 uppercase tracking-tight">Preview: {template.name}</h2>
                    </div>
                    <div className="flex space-x-3">
                        <button onClick={handlePrint} className="px-8 py-3 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all">
                            Print Final Document
                        </button>
                        <button onClick={onClose} className="p-3 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl transition-all text-slate-400">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* Content Area - ADJUST FOR PRINT */}
                <div className="flex-1 overflow-y-auto bg-slate-100 p-10 flex justify-center print:p-0 print:bg-white print:overflow-visible">
                    <div className="bg-white w-[210mm] min-h-[297mm] shadow-2xl p-[20mm] relative print-document print:shadow-none print:w-full print:min-h-0 print:p-0">
                        <style dangerouslySetInnerHTML={{ __html: template.css }} />
                        <div 
                            className="template-render-root"
                            dangerouslySetInnerHTML={{ __html: injectData(template.html) }} 
                        />
                    </div>
                </div>
            </div>
            
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    @page { margin: 0; size: auto; }
                    body { background: white !important; }
                    
                    /* Hide the main app root to prevent double content */
                    #root { display: none !important; }
                    
                    /* Reset the modal container styles that interfere with print */
                    .preview-modal-root {
                        position: static !important;
                        background: none !important;
                        padding: 0 !important;
                        display: block !important;
                        overflow: visible !important;
                        height: auto !important;
                        z-index: auto !important;
                    }
                    
                    /* Ensure the print document is visible and positioned correctly */
                    .print-document {
                        display: block !important;
                        position: relative !important;
                        width: 100% !important;
                        height: auto !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        visibility: visible !important;
                        left: 0 !important;
                        top: 0 !important;
                        box-shadow: none !important;
                    }
                    
                    /* Helper to hide UI elements */
                    .print\\:hidden { display: none !important; }
                }
            ` }} />
        </div>,
        document.body
    );
};
