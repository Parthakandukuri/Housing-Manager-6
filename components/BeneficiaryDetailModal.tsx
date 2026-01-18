

import React, { useState, useMemo } from 'react';
import { Beneficiary, Unit, BeneficiaryStatus, DocType, SystemConfig, Project, Building } from '../types';
import { 
  X, User, MapPin, IndianRupee, Home, Zap, Droplets, History, CheckCircle2, AlertCircle, Printer, Trash2, ShieldCheck, AlertTriangle, Scale, Save, RefreshCw, Landmark, Calculator, Landmark as BankIcon, Briefcase, FileText, ClipboardList, Stamp, Key, Lock, Archive, AlertOctagon, Undo2, ChevronDown, ChevronUp
} from 'lucide-react';
import { formatINR, formatDate } from '../utils';

interface BeneficiaryDetailModalProps {
  beneficiary: Beneficiary;
  unit: Unit;
  systemConfig: SystemConfig;
  projects?: Project[];
  buildings?: Building[];
  onClose: () => void;
  onPrint: (type: DocType, data?: Beneficiary) => void;
  onUpdate: (b: Beneficiary) => void;
}

export const BeneficiaryDetailModal: React.FC<BeneficiaryDetailModalProps> = ({ 
  beneficiary, 
  unit, 
  systemConfig,
  projects,
  buildings,
  onClose, 
  onPrint,
  onUpdate
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'audit' | 'termination'>('overview');
  const [penalty, setPenalty] = useState(beneficiary.penaltyAmount || 0);
  const [terminationReason, setTerminationReason] = useState(beneficiary.terminationReason || (systemConfig.terminationReasons[0] || ''));
  const [cancellationNotes, setCancellationNotes] = useState(beneficiary.cancellationNotes || '');
  const [benRefund, setBenRefund] = useState(beneficiary.beneficiaryRefundAmount || 0);
  const [bankRefund, setBankRefund] = useState(beneficiary.bankRefundAmount || 0);
  const [isFinanceExpanded, setIsFinanceExpanded] = useState(false);

  // NOC specific entry state
  const [showNocForm, setShowNocForm] = useState(false);
  const [nocBankDetails, setNocBankDetails] = useState({
    bankName: beneficiary.bankName || '',
    bankBranch: beneficiary.bankBranch || '',
    loanMode: beneficiary.loanMode || 'Home Loan',
    roi: beneficiary.roi || 0,
    loanTenureYears: beneficiary.loanTenureYears || 0,
    emiAmount: beneficiary.emiAmount || 0,
    amountReceivedFromBank: beneficiary.amountReceivedFromBank || 0
  });

  const stats = useMemo(() => {
    // Determine Financial Context from Inventory if available
    const project = projects?.find(p => p.name === beneficiary.project);
    const building = buildings?.find(b => b.projectId === project?.id && b.name === beneficiary.building);

    // Fallback to beneficiary snapshot if project/building not found
    const securityDeposit = project?.securityDeposit || 10000; // Default or 0
    const onlyFlatCost = project?.onlyFlatCost || beneficiary.totalCost;
    const challanAmt = project?.challanAmount || 0;
    
    const waterDep = building?.waterDepositRate || beneficiary.waterDepositAmt;
    const elecDep = building?.electricDepositRate || beneficiary.electricDepositAmt;
    const totalToCollect = building?.totalFlatCostToCollect || (onlyFlatCost + waterDep + elecDep);
    
    // Total Due should represent the definitive target collection for this unit
    const totalDue = totalToCollect;
    
    const totalPaid = beneficiary.sharePaid + beneficiary.waterPaid + beneficiary.elecPaid;
    const netRefundable = Math.max(0, totalPaid - penalty);
    
    const progress = Math.min(100, (totalPaid / (totalDue || 1)) * 100);
    
    // 1) Challan is printed - amount received >= challan amount defined in project
    const isChallanPaid = beneficiary.sharePaid >= challanAmt; 
    
    // 7) Possession enabled only if "Total Flat cost to collect" is received.
    // Explicitly using totalToCollect from building inventory if available.
    const isFullClearance = totalPaid >= totalToCollect;

    return { 
        totalPaid, netRefundable, totalDue, progress, 
        isChallanPaid, isFullClearance, challanAmt,
        onlyFlatCost, waterDep, elecDep
    };
  }, [beneficiary, penalty, projects, buildings]);

  // Sync refund division logic
  const handleAutoDivide = () => {
      const bankMax = beneficiary.amountReceivedFromBank || 0;
      const totalToRefund = stats.netRefundable;
      const bankPortion = Math.min(totalToRefund, bankMax);
      const benPortion = Math.max(0, totalToRefund - bankPortion);
      setBankRefund(bankPortion);
      setBenRefund(benPortion);
  };

  const handleNocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = {
      ...beneficiary,
      ...nocBankDetails,
      nocDate: new Date().toISOString()
    };
    onUpdate(updated);
    setShowNocForm(false);
    // CRITICAL FIX: Pass the updated object to onPrint so the preview has the latest bank details immediately
    onPrint('NOC', updated);
  };

  const handleTermination = () => {
    if (!window.confirm("CRITICAL: Finalize Allotment Termination? This action will mark the unit as vacant and initiate refund protocols.")) return;
    
    // Safety check for fund division
    if (Math.abs((benRefund + bankRefund) - stats.netRefundable) > 1) {
        if(!window.confirm(`Warning: Division sum (${formatINR(benRefund + bankRefund)}) does not match Net Refundable (${formatINR(stats.netRefundable)}). Proceed anyway?`)) return;
    }

    onUpdate({
        ...beneficiary,
        status: BeneficiaryStatus.Withdrawn,
        terminationDate: new Date().toISOString(),
        terminationReason: terminationReason,
        cancellationNotes: cancellationNotes,
        penaltyAmount: penalty,
        beneficiaryRefundAmount: benRefund,
        bankRefundAmount: bankRefund,
        registrationReady: false
    });
    alert("Termination sequence committed to record.");
  };

  const toggleRefundStep = (field: keyof Beneficiary) => {
      onUpdate({ ...beneficiary, [field]: !beneficiary[field] });
  };

  const handleFinanceDataChange = (field: keyof Beneficiary, value: any) => {
      onUpdate({ ...beneficiary, [field]: value });
  };

  const isInactive = [BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(beneficiary.status);

  const auditHistory = [
    { label: 'Challan Protocol', first: beneficiary.challanFirstPrintDate, count: beneficiary.challanPrintCount, icon: <FileText size={16} /> },
    { label: 'Allotment Protocol', first: beneficiary.allotmentFirstPrintDate, count: beneficiary.allotmentPrintCount, icon: <Stamp size={16} /> },
    { label: 'Loan NOC (Optional)', first: beneficiary.nocFirstPrintDate, count: beneficiary.nocPrintCount, icon: <Briefcase size={16} /> },
    { label: 'Consolidated Receipt', first: beneficiary.receiptFirstPrintDate, count: beneficiary.receiptPrintCount, icon: <ClipboardList size={16} /> },
    { label: 'Water Receipt', first: beneficiary.waterReceiptFirstPrintDate, count: beneficiary.waterReceiptPrintCount, icon: <Droplets size={16} /> },
    { label: 'Electricity Meter', first: beneficiary.elecReceiptFirstPrintDate, count: beneficiary.elecReceiptPrintCount, icon: <Zap size={16} /> },
    { label: 'Possession Letters', first: beneficiary.possessionFirstPrintDate, count: beneficiary.possessionPrintCount, icon: <Key size={16} /> },
    { label: 'Demand Letters', first: beneficiary.demandNoticeFirstPrintDate, count: beneficiary.demandNoticePrintCount, icon: <AlertCircle size={16} /> },
  ];

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-6xl rounded-[48px] shadow-2xl flex flex-col overflow-hidden max-h-[95vh]">
        <div className="p-8 bg-slate-900 text-white flex justify-between items-center">
          <div className="flex items-center space-x-6">
            <div className={`w-16 h-16 rounded-3xl flex items-center justify-center text-white font-black text-2xl ${isInactive ? 'bg-rose-500' : 'bg-indigo-600'}`}>{beneficiary.name.charAt(0)}</div>
            <div>
              <h2 className="text-xl font-black">{beneficiary.name}</h2>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">VID: {beneficiary.virtualAccountId} • <span className={isInactive ? "text-rose-400" : "text-emerald-400"}>{beneficiary.status}</span></p>
            </div>
          </div>
          <button onClick={onClose} className="p-4 hover:bg-slate-800 rounded-3xl transition-all text-slate-400"><X size={28} /></button>
        </div>

        <div className="bg-slate-50 border-b border-slate-100 px-10 flex gap-6">
            <button onClick={() => setActiveTab('overview')} className={`py-4 text-[10px] font-black uppercase tracking-[0.2em] border-b-2 transition-all ${activeTab === 'overview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}>Overview</button>
            <button onClick={() => setActiveTab('audit')} className={`py-4 text-[10px] font-black uppercase tracking-[0.2em] border-b-2 transition-all ${activeTab === 'audit' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}>Activity Audit Log</button>
            <button onClick={() => setActiveTab('termination')} className={`py-4 text-[10px] font-black uppercase tracking-[0.2em] border-b-2 transition-all ${activeTab === 'termination' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}>Termination Desk</button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50 relative">
          {showNocForm && (
            <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-md p-8 md:p-16 animate-in fade-in zoom-in-95 duration-300 rounded-[48px]">
              <div className="max-w-2xl mx-auto">
                <div className="flex justify-between items-center mb-10">
                  <div>
                    <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight flex items-center">
                      <BankIcon className="mr-3 text-indigo-600" /> NOC Bank Record
                    </h3>
                  </div>
                  <button onClick={() => setShowNocForm(false)} className="p-2 text-slate-300 hover:text-rose-500"><X /></button>
                </div>
                
                <form onSubmit={handleNocSubmit} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField label="Bank Name" name="bankName" required value={nocBankDetails.bankName} onChange={(e: any) => setNocBankDetails({...nocBankDetails, bankName: e.target.value})} />
                    <InputField label="Branch Name" name="bankBranch" value={nocBankDetails.bankBranch} onChange={(e: any) => setNocBankDetails({...nocBankDetails, bankBranch: e.target.value})} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField label="Loan Amount (₹)" name="amountReceivedFromBank" type="number" value={nocBankDetails.amountReceivedFromBank} onChange={(e: any) => setNocBankDetails({...nocBankDetails, amountReceivedFromBank: Number(e.target.value)})} />
                    <div className="space-y-1">
                        <label htmlFor="loanMode" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loan Type</label>
                        <select 
                            id="loanMode"
                            name="loanMode"
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:bg-white transition-all"
                            value={nocBankDetails.loanMode}
                            onChange={(e) => setNocBankDetails({...nocBankDetails, loanMode: e.target.value as any})}
                        >
                            <option value="Home Loan">Home Loan</option>
                            <option value="Mortgage Loan">Mortgage Loan</option>
                        </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-6">
                    <InputField label="ROI (%)" name="roi" type="number" value={nocBankDetails.roi} onChange={(e: any) => setNocBankDetails({...nocBankDetails, roi: Number(e.target.value)})} />
                    <InputField label="Tenure (Years)" name="loanTenureYears" type="number" value={nocBankDetails.loanTenureYears} onChange={(e: any) => setNocBankDetails({...nocBankDetails, loanTenureYears: Number(e.target.value)})} />
                    <InputField label="EMI (₹)" name="emiAmount" type="number" value={nocBankDetails.emiAmount} onChange={(e: any) => setNocBankDetails({...nocBankDetails, emiAmount: Number(e.target.value)})} />
                  </div>
                  <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center">
                    <Save className="mr-2" size={16} /> Save & Generate NOC
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              {/* Left Col: Details */}
              <div className="xl:col-span-2 space-y-8">
                <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-full -mr-16 -mt-16 opacity-50 group-hover:scale-110 transition-transform"></div>
                    <div className="flex justify-between items-start relative z-10">
                        <div>
                            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight mb-6">Unit Allocation</h3>
                            <div className="grid grid-cols-2 gap-x-12 gap-y-6">
                                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Project</p><p className="text-sm font-bold text-slate-800">{beneficiary.project}</p></div>
                                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Wing / Building</p><p className="text-sm font-bold text-slate-800">{beneficiary.building}</p></div>
                                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Flat Number</p><p className="text-sm font-bold text-slate-800">{beneficiary.flatNumber}</p></div>
                                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Floor</p><p className="text-sm font-bold text-slate-800">{beneficiary.floor}</p></div>
                                {/* Removed Carpet Area as requested */}
                                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Virtual Account</p><p className="text-sm font-bold text-indigo-600 font-mono">{beneficiary.virtualAccountId}</p></div>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="inline-block p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Liability</p>
                                <p className="text-2xl font-black text-slate-800">{formatINR(stats.totalDue)}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Financial Summary */}
                <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm relative overflow-hidden">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center"><Calculator className="mr-2 text-indigo-600" /> Financial Snapshot</h3>
                        <button onClick={() => setIsFinanceExpanded(!isFinanceExpanded)} className="text-xs font-bold text-indigo-600 flex items-center bg-indigo-50 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-all">
                            {isFinanceExpanded ? <ChevronUp size={14} className="mr-1" /> : <ChevronDown size={14} className="mr-1" />}
                            {isFinanceExpanded ? 'Collapse' : 'Expand Details'}
                        </button>
                    </div>
                    
                    <div className="space-y-6">
                        <div className="flex items-center gap-4">
                            <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-600 rounded-full transition-all duration-1000" style={{ width: `${stats.progress}%` }}></div>
                            </div>
                            <span className="text-xs font-black text-indigo-600">{stats.progress.toFixed(1)}% Paid</span>
                        </div>

                        <div className="grid grid-cols-3 gap-4 text-center">
                            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                                <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">Total Paid</p>
                                <p className="text-xl font-black text-emerald-800">{formatINR(stats.totalPaid)}</p>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Liability</p>
                                <p className="text-xl font-black text-slate-700">{formatINR(stats.totalDue)}</p>
                            </div>
                            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
                                <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest mb-1">Pending Due</p>
                                <p className="text-xl font-black text-rose-700">{formatINR(stats.totalDue - stats.totalPaid)}</p>
                            </div>
                        </div>

                        {isFinanceExpanded && (
                            <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-top-2">
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Base Flat Cost</p>
                                    <div className="flex justify-between items-center text-xs font-bold bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <span>Paid: {formatINR(beneficiary.sharePaid)}</span>
                                        <span className="text-slate-400">/ {formatINR(stats.onlyFlatCost)}</span>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Water Deposit</p>
                                    <div className="flex justify-between items-center text-xs font-bold bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <span>Paid: {formatINR(beneficiary.waterPaid)}</span>
                                        <span className="text-slate-400">/ {formatINR(stats.waterDep)}</span>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Elec. Deposit</p>
                                    <div className="flex justify-between items-center text-xs font-bold bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <span>Paid: {formatINR(beneficiary.elecPaid)}</span>
                                        <span className="text-slate-400">/ {formatINR(stats.elecDep)}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                        
                        {/* Transaction Ledger Table */}
                        <div className="mt-8 pt-6 border-t border-slate-100">
                            <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4">Transaction Ledger</h4>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50 text-[9px] font-black uppercase text-slate-400 tracking-wider">
                                        <tr>
                                            <th className="px-4 py-2">Date</th>
                                            <th className="px-4 py-2">Type</th>
                                            <th className="px-4 py-2">UTR / Ref</th>
                                            <th className="px-4 py-2 text-right">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50 text-[10px] font-bold text-slate-600">
                                        {(!beneficiary.paymentHistory || beneficiary.paymentHistory.length === 0) ? (
                                            <tr><td colSpan={4} className="px-4 py-4 text-center text-slate-300 italic">No transactions found.</td></tr>
                                        ) : (
                                            beneficiary.paymentHistory.map((p, idx) => (
                                                <tr key={idx} className="hover:bg-slate-50/50">
                                                    <td className="px-4 py-2">{new Date(p.date).toLocaleDateString('en-IN')}</td>
                                                    <td className="px-4 py-2">{p.type}</td>
                                                    <td className="px-4 py-2 font-mono">{p.transactionId}</td>
                                                    <td className="px-4 py-2 text-right text-indigo-600">{formatINR(p.amount)}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
              </div>

              {/* Right Col: Actions */}
              <div className="xl:col-span-1 space-y-6">
                <div className="bg-slate-900 text-white p-8 rounded-[40px] shadow-lg">
                    <h3 className="text-lg font-black uppercase tracking-tight mb-6 flex items-center">
                        <Printer className="mr-3 text-indigo-400" /> Document Prints
                    </h3>
                    <div className="space-y-3">
                        <button onClick={() => onPrint('Challan')} className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 group">
                            <span className="text-xs font-bold">Booking Challan</span>
                            <Printer size={16} className="text-indigo-400 group-hover:text-white transition-colors" />
                        </button>
                        <button onClick={() => onPrint('Allotment')} disabled={!stats.isChallanPaid} className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border border-white/5 group ${!stats.isChallanPaid ? 'opacity-50 cursor-not-allowed bg-white/5' : 'bg-white/5 hover:bg-white/10'}`}>
                            <span className="text-xs font-bold">Allotment Letter</span>
                            {!stats.isChallanPaid ? <Lock size={14} className="text-rose-400" /> : <Printer size={16} className="text-emerald-400 group-hover:text-white transition-colors" />}
                        </button>
                        <button 
                            onClick={() => {
                                if(beneficiary.nocDate) onPrint('NOC');
                                else setShowNocForm(true);
                            }} 
                            className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 group"
                        >
                            <span className="text-xs font-bold">Bank NOC</span>
                            <div className="flex items-center">
                                {beneficiary.nocDate ? <CheckCircle2 size={14} className="text-emerald-500 mr-2" /> : <span className="text-[9px] text-amber-400 mr-2">Draft</span>}
                                <Printer size={16} className="text-indigo-400 group-hover:text-white transition-colors" />
                            </div>
                        </button>
                        
                        <button onClick={() => onPrint('Receipt')} className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 group">
                            <span className="text-xs font-bold">Consolidated Receipt</span>
                            <ClipboardList size={16} className="text-indigo-400 group-hover:text-white transition-colors" />
                        </button>
                        <button onClick={() => onPrint('WaterReceipt')} className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 group">
                            <span className="text-xs font-bold">Water Receipt</span>
                            <Droplets size={16} className="text-cyan-400 group-hover:text-white transition-colors" />
                        </button>
                        <button onClick={() => onPrint('ElecReceipt')} className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 group">
                            <span className="text-xs font-bold">Electricity Receipt</span>
                            <Zap size={16} className="text-yellow-400 group-hover:text-white transition-colors" />
                        </button>

                        <button onClick={() => onPrint('Possession')} disabled={!stats.isFullClearance} className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border border-white/5 group ${!stats.isFullClearance ? 'opacity-50 cursor-not-allowed bg-white/5' : 'bg-white/5 hover:bg-white/10'}`}>
                            <span className="text-xs font-bold">Possession Letter</span>
                            {!stats.isFullClearance ? <Lock size={14} className="text-rose-400" /> : <Key size={16} className="text-indigo-400 group-hover:text-white transition-colors" />}
                        </button>
                        <button onClick={() => onPrint('DemandNotice')} className="w-full flex items-center justify-between p-4 bg-rose-500/10 hover:bg-rose-500/20 rounded-2xl transition-all border border-rose-500/20 text-rose-300 group">
                            <span className="text-xs font-bold">Demand Notice</span>
                            <AlertCircle size={16} className="text-rose-400 group-hover:text-rose-200 transition-colors" />
                        </button>
                    </div>
                </div>
                
                {/* Manual Override for Possession Status - Only for Admins */}
                {beneficiary.status === BeneficiaryStatus.PossessionGiven && (
                    <div className="bg-emerald-50 p-6 rounded-[32px] border border-emerald-100 text-center">
                        <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600 mb-2" />
                        <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Handover Complete</p>
                        <p className="text-xs font-bold text-emerald-800 mt-1">{formatDate(beneficiary.handoverDate)}</p>
                    </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-8 border-b border-slate-50 flex justify-between items-center">
                    <h3 className="font-black text-slate-800 uppercase tracking-tight">Timeline & Document Audit</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">System generated verification log</p>
                </div>
                <div className="divide-y divide-slate-50">
                    {auditHistory.map((item, idx) => (
                        <div key={idx} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-xl ${item.first ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                                    {item.icon}
                                </div>
                                <div>
                                    <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{item.label}</p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                                        {item.first ? `Generated ${item.count || 1} Times` : 'Not yet generated'}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                {item.first ? (
                                    <>
                                        <p className="text-xs font-black text-indigo-600">{new Date(item.first).toLocaleDateString('en-IN')}</p>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{new Date(item.first).toLocaleTimeString('en-IN')}</p>
                                    </>
                                ) : (
                                    <span className="px-3 py-1 bg-slate-100 text-slate-400 rounded-lg text-[9px] font-black uppercase tracking-widest">Pending</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
          )}

          {activeTab === 'termination' && (
            <div className="space-y-8">
                <div className="bg-rose-50 p-8 rounded-[40px] border border-rose-100 flex items-start gap-6">
                    <div className="p-4 bg-white rounded-2xl text-rose-500 shadow-sm"><AlertTriangle size={32} /></div>
                    <div>
                        <h3 className="text-xl font-black text-rose-800 uppercase tracking-tight">Termination Protocol</h3>
                        <p className="text-sm text-rose-700 font-medium leading-relaxed mt-2 max-w-2xl">
                            Initiating termination will permanently flag this allotment as withdrawn/cancelled. 
                            This action triggers the refund calculation engine and releases the unit back to inventory after approval.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm space-y-6">
                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight border-b border-slate-50 pb-4">Reason for Withdrawal</h4>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label htmlFor="terminationReason" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Primary Reason</label>
                                <select 
                                    id="terminationReason"
                                    name="terminationReason"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:bg-white"
                                    value={terminationReason}
                                    onChange={(e) => setTerminationReason(e.target.value)}
                                >
                                    {systemConfig.terminationReasons.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="cancellationNotes" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detailed Notes / Remarks</label>
                                <textarea 
                                    id="cancellationNotes"
                                    name="cancellationNotes"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm font-medium outline-none focus:bg-white h-32 resize-none"
                                    placeholder="Enter administrative notes regarding this cancellation..."
                                    value={cancellationNotes}
                                    onChange={(e) => setCancellationNotes(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm space-y-6">
                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight border-b border-slate-50 pb-4">Refund Calculation Engine</h4>
                        
                        <div className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Paid (Gross)</span>
                            <span className="text-lg font-black text-slate-800">{formatINR(stats.totalPaid)}</span>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="flex-1 space-y-1">
                                    <label htmlFor="penalty" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Penalty / Deduction</label>
                                    <input 
                                        id="penalty"
                                        name="penalty"
                                        type="number" 
                                        className="w-full border border-slate-200 rounded-xl p-3 text-sm font-black text-rose-600 outline-none"
                                        value={penalty}
                                        onChange={(e) => setPenalty(Number(e.target.value))}
                                    />
                                </div>
                                <div className="flex-1 space-y-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Net Refundable</label>
                                    <div className="w-full bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-sm font-black text-emerald-700">
                                        {formatINR(stats.netRefundable)}
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                                <div className="flex justify-between items-center mb-3">
                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Refund Distribution</span>
                                    <button onClick={handleAutoDivide} className="text-[9px] font-bold text-indigo-600 hover:underline">Auto-Calculate Split</button>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label htmlFor="bankRefund" className="text-[9px] font-bold text-slate-400 uppercase">To Bank (Mortgage)</label>
                                        <input 
                                            id="bankRefund"
                                            name="bankRefund"
                                            type="number" 
                                            className="w-full border border-slate-200 rounded-xl p-2 text-xs font-bold outline-none focus:border-indigo-500"
                                            value={bankRefund}
                                            onChange={(e) => setBankRefund(Number(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label htmlFor="benRefund" className="text-[9px] font-bold text-slate-400 uppercase">To Beneficiary</label>
                                        <input 
                                            id="benRefund"
                                            name="benRefund"
                                            type="number" 
                                            className="w-full border border-slate-200 rounded-xl p-2 text-xs font-bold outline-none focus:border-indigo-500"
                                            value={benRefund}
                                            onChange={(e) => setBenRefund(Number(e.target.value))}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button 
                            onClick={handleTermination}
                            className="w-full py-4 bg-rose-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-rose-200 hover:bg-rose-700 transition-all flex items-center justify-center"
                        >
                            <Trash2 size={16} className="mr-2" /> Confirm Termination
                        </button>
                    </div>
                </div>

                {isInactive && (
                    <div className="bg-slate-900 text-white p-8 rounded-[40px] shadow-2xl">
                        <h4 className="text-sm font-black uppercase tracking-widest mb-6 text-indigo-400 flex items-center">
                            <RefreshCw size={16} className="mr-2" /> Refund Workflow Status
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/5">
                                <span className="text-xs font-bold">Department Approval</span>
                                <button 
                                    onClick={() => toggleRefundStep('refundApprovedByDept')}
                                    className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase transition-all ${beneficiary.refundApprovedByDept ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-400'}`}
                                >
                                    {beneficiary.refundApprovedByDept ? 'Approved' : 'Mark Approved'}
                                </button>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/5">
                                <span className="text-xs font-bold">Bank Processing</span>
                                {beneficiary.refundProcessed ? (
                                    <div className="text-right">
                                        <span className="text-emerald-400 text-[10px] font-black uppercase block">Processed</span>
                                        <span className="text-[9px] text-slate-400">{formatDate(beneficiary.refundProcessedDate)}</span>
                                    </div>
                                ) : (
                                    <button 
                                        onClick={() => onUpdate({...beneficiary, refundProcessed: true, refundProcessedDate: new Date().toISOString()})}
                                        disabled={!beneficiary.refundApprovedByDept}
                                        className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase transition-all ${!beneficiary.refundApprovedByDept ? 'opacity-50 cursor-not-allowed bg-slate-700' : 'bg-indigo-500 text-white'}`}
                                    >
                                        Mark Processed
                                    </button>
                                )}
                            </div>
                            <div className="col-span-1 md:col-span-2 space-y-2">
                                <label htmlFor="refundBatchNumber" className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Bank Remarks / UTR</label>
                                <input 
                                    id="refundBatchNumber"
                                    name="refundBatchNumber"
                                    type="text" 
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs font-mono text-indigo-300 outline-none focus:border-indigo-500"
                                    placeholder="Enter UTR or Batch Reference..."
                                    value={beneficiary.refundBatchNumber || ''}
                                    onChange={(e) => handleFinanceDataChange('refundBatchNumber', e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const InputField = ({ label, name, type = "text", value, onChange, required, placeholder }: any) => (
  <div className="space-y-1">
    <label htmlFor={name} className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</label>
    <input 
      id={name}
      name={name}
      type={type} 
      value={value} 
      onChange={onChange}
      required={required}
      placeholder={placeholder}
      className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:bg-white transition-all focus:ring-2 focus:ring-indigo-500/20"
    />
  </div>
);