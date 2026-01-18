
import React, { useState } from 'react';
import { Beneficiary, BeneficiaryStatus } from '../types';
import { Check, X, Key, AlertTriangle, FileText, Printer, Lock, CheckCircle, Eye, Calendar } from 'lucide-react';

interface HandoverChecklistProps {
  beneficiary: Beneficiary;
  onUpdate: (updated: Beneficiary) => void;
  onGeneratePossession: (b: Beneficiary) => void;
  onGenerateKeyHandover: (b: Beneficiary) => void;
  onGenerateConsent: (b: Beneficiary) => void;
  userName: string; // Receive logged-in user name
}

export const HandoverChecklist: React.FC<HandoverChecklistProps> = ({ 
  beneficiary, 
  onUpdate, 
  onGeneratePossession,
  onGenerateKeyHandover,
  onGenerateConsent,
  userName
}) => {
  const [loading, setLoading] = useState(false);
  const [visualChecker, setVisualChecker] = useState(beneficiary.handoverVisualDocCheckedBy || '');
  
  // DATE FIX: Use local date string (YYYY-MM-DD) instead of ISO (UTC) to prevent "yesterday" bugs
  const getLocalDateString = (dateStr?: string) => {
      const d = dateStr ? new Date(dateStr) : new Date();
      // en-CA outputs YYYY-MM-DD which works with input type="date"
      return d.toLocaleDateString('en-CA');
  };

  const [handoverDate, setHandoverDate] = useState(getLocalDateString(beneficiary.handoverDate));

  // Checks for strict prerequisite completion
  const isFullyPaid = beneficiary.sharePaid >= beneficiary.totalCost;
  
  // Strict readiness check - Documents are UNLOCKED only if this is true
  // Note: Since KeyHandoverDesk only shows beneficiaries with Possession Letter printed, 
  // we check against possessionPrintDate or explicit status.
  const isReady = beneficiary.status === BeneficiaryStatus.ReadyForHandover || !!beneficiary.possessionPrintDate;

  const handleHandover = async () => {
    if (!isReady) return;
    if (!visualChecker.trim()) {
        alert("Please enter the name of the official who checked the Visual Documentation.");
        return;
    }
    if(!window.confirm("Confirm Key Handover? This will generate a timestamped consent record.")) return;

    setLoading(true);
    
    // Capture Date AND Time correctly
    const now = new Date();
    const selected = new Date(handoverDate);
    // Combine selected date with current time
    selected.setHours(now.getHours(), now.getMinutes(), now.getSeconds());

    const updated = {
        ...beneficiary,
        status: BeneficiaryStatus.PossessionGiven,
        handoverDate: selected.toISOString(), // Saves full timestamp
        handoverStaff: userName, // Use actual logged-in user
        keyReceivedConsent: true,
        handoverVisualDocCheckedBy: visualChecker
    };

    // Direct save via prop (App.tsx handles API)
    await onUpdate(updated);
    setLoading(false);
  };

  if (beneficiary.status === BeneficiaryStatus.PossessionGiven) {
     return (
        <div className="bg-green-50 border border-green-200 rounded-[32px] p-8 text-center animate-in zoom-in duration-300">
            <div className="flex justify-center mb-6">
                <div className="bg-green-100 p-4 rounded-full shadow-inner">
                    <Key className="w-10 h-10 text-green-600" />
                </div>
            </div>
            <h3 className="text-2xl font-black text-green-800 uppercase tracking-tight">Protocol Completed</h3>
            <p className="text-green-700 mt-2 font-medium italic">Key handover confirmed on {new Date(beneficiary.handoverDate!).toLocaleDateString('en-IN')}</p>
            
            <div className="flex justify-center gap-8 mt-4 mb-8">
                <p className="text-[10px] text-green-600 font-black uppercase tracking-widest">Auth Staff: {beneficiary.handoverStaff}</p>
                <p className="text-[10px] text-green-600 font-black uppercase tracking-widest">Visual Check: {beneficiary.handoverVisualDocCheckedBy}</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button 
                  onClick={() => onGeneratePossession(beneficiary)}
                  className="inline-flex items-center justify-center px-6 py-3 bg-green-600 text-white rounded-2xl hover:bg-green-700 transition-all text-[10px] font-black uppercase tracking-widest shadow-xl shadow-green-100"
              >
                  <FileText className="w-4 h-4 mr-2" /> Possession Letter
              </button>
              <button 
                  onClick={() => onGenerateKeyHandover(beneficiary)}
                  className="inline-flex items-center justify-center px-6 py-3 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-100"
              >
                  <Printer className="w-4 h-4 mr-2" /> Key Letter
              </button>
              <button 
                  onClick={() => onGenerateConsent(beneficiary)}
                  className="inline-flex items-center justify-center px-6 py-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition-all text-[10px] font-black uppercase tracking-widest shadow-xl shadow-slate-100"
              >
                  <Check className="w-4 h-4 mr-2" /> Consent Form
              </button>
            </div>
        </div>
     )
  }

  return (
    <div className="bg-white rounded-[40px] border border-slate-100 shadow-2xl p-8 md:p-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h3 className="text-xl font-black text-slate-800 flex items-center uppercase tracking-tight">
            <Key className="w-6 h-6 mr-3 text-indigo-600" />
            Handover Record
          </h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Final Authorization & Key Release</p>
        </div>
        {!isReady && (
          <div className="bg-rose-50 px-4 py-2 rounded-2xl border border-rose-100 flex items-center text-rose-600">
            <Lock size={14} className="mr-2" />
            <span className="text-[10px] font-black uppercase tracking-widest">Action Locked</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {/* Simple Inputs Section */}
         <div className="space-y-4">
             <div className="flex flex-col space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                    <Calendar size={12} className="mr-2" /> Physical Handover Date
                </label>
                <input 
                    type="date"
                    value={handoverDate}
                    onChange={(e) => setHandoverDate(e.target.value)}
                    disabled={!isReady}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                />
             </div>
             <div className="flex flex-col space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                    <Eye size={12} className="mr-2" /> Visual Documentation Checked By (Name)
                </label>
                <input 
                    type="text" 
                    value={visualChecker}
                    onChange={(e) => setVisualChecker(e.target.value)}
                    disabled={!isReady}
                    placeholder="Enter Staff Name..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                />
             </div>
         </div>

         {/* Readiness Status */}
         <div className="bg-slate-50 rounded-[32px] p-6 border border-slate-100">
             <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Prerequisites Check</h4>
             <div className="space-y-3">
                 <SimpleCheck label="Full Payment Cleared" checked={isFullyPaid} />
                 <SimpleCheck label="Agreement Registered" checked={beneficiary.agreementExecuted} />
                 <SimpleCheck label="Society Registration" checked={!!beneficiary.isSocietyMember} />
                 <SimpleCheck label="Possession Letter" checked={!!beneficiary.possessionPrintDate} />
             </div>
         </div>
      </div>

      <div className="mt-8 pt-8 border-t border-slate-50">
        {!isReady ? (
             <div className="flex items-start p-6 bg-amber-50 rounded-[32px] border border-amber-100 text-amber-800 text-sm">
                <AlertTriangle className="w-6 h-6 mr-4 flex-shrink-0 mt-0.5 text-amber-600" />
                <div className="space-y-1">
                    <p className="font-black uppercase text-xs tracking-tight">Key Status: Pending</p>
                    <p className="text-xs opacity-80 leading-relaxed font-medium">
                        Handover cannot proceed until all financial and legal steps are marked complete in the system. Current status must be 'Ready For Handover'.
                    </p>
                </div>
             </div>
        ) : (
            <div className="space-y-6">
                 <div className="flex gap-4">
                     <button
                        onClick={() => onGenerateConsent(beneficiary)}
                        className="flex-1 py-4 bg-white border-2 border-slate-100 text-slate-600 rounded-[24px] text-[10px] font-black uppercase tracking-widest hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm flex items-center justify-center gap-2"
                     >
                        <Printer size={16} /> Print Consent Letter
                     </button>
                     <button
                        onClick={handleHandover}
                        disabled={loading}
                        className="flex-[2] py-4 bg-slate-900 text-white rounded-[24px] text-xs font-black uppercase tracking-[0.3em] flex items-center justify-center gap-3 shadow-2xl shadow-slate-100 hover:bg-indigo-600 transition-all active:scale-95 disabled:opacity-50"
                     >
                        {loading ? "PROCESSING..." : "Confirm & Issue Keys"}
                     </button>
                 </div>
            </div>
        )}
      </div>
    </div>
  );
};

const SimpleCheck = ({ label, checked }: { label: string, checked: boolean }) => (
    <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-600">{label}</span>
        {checked ? <CheckCircle size={16} className="text-emerald-500" /> : <div className="w-4 h-4 rounded-full border-2 border-slate-300"></div>}
    </div>
);
