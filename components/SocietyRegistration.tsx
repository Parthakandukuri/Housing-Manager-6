
import React, { useState, useMemo } from 'react';
import { Beneficiary, Project, BeneficiaryStatus, SystemConfig } from '../types';
import { 
  Building2, Search, IndianRupee, Calendar, CheckCircle, ShieldCheck, 
  UserPlus, Filter, ArrowRight, Table, Download, Edit3, X, 
  CreditCard, Hash, MessageSquare, AlertCircle, AlertTriangle
} from 'lucide-react';
import { formatINR, formatDate } from '../utils';

interface SocietyRegistrationProps {
// ... rest of the file ...
  beneficiaries: Beneficiary[];
  projects: Project[];
  systemConfig: SystemConfig;
  onUpdate: (b: Beneficiary) => void;
}

export const SocietyRegistration: React.FC<SocietyRegistrationProps> = ({ beneficiaries, projects, systemConfig, onUpdate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Retrieve current fee dynamically based on context or default
  const getProjectFee = (projName: string) => {
      const proj = projects.find(p => p.name === projName);
      return proj?.societyDepositRate || 10000;
  };

  const stats = useMemo(() => {
    const active = beneficiaries.filter(b => b.status !== BeneficiaryStatus.Rejected && b.status !== BeneficiaryStatus.WaitingList);
    const registeredCount = active.filter(b => b.isSocietyMember).length;
    const pendingCount = active.filter(b => !b.isSocietyMember).length;
    const totalReceived = active.reduce((acc, b) => acc + (b.societyRegistrationAmount || 0), 0);
    
    // Calculate pending based on individual project rates
    const totalPending = active.filter(b => !b.isSocietyMember).reduce((acc, b) => {
        return acc + getProjectFee(b.project);
    }, 0);

    return { total: active.length, registered: registeredCount, pending: pendingCount, collection: totalReceived, pendingFund: totalPending };
  }, [beneficiaries, projects]);

  const filteredList = useMemo(() => {
    return beneficiaries.filter(b => {
      const matchesSearch = b.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           b.applicationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           b.contactNumber.includes(searchTerm);
      const matchesProject = projectFilter === 'All' || b.project === projectFilter;
      return matchesSearch && matchesProject && b.status !== BeneficiaryStatus.Rejected && b.status !== BeneficiaryStatus.WaitingList;
    });
  }, [beneficiaries, searchTerm, projectFilter]);

  const selectedBeneficiary = beneficiaries.find(b => b.id === selectedId);
  const currentFee = selectedBeneficiary ? getProjectFee(selectedBeneficiary.project) : 0;

  const handleRegister = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedBeneficiary) return;
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount'));
    const date = formData.get('date') as string;
    const mode = formData.get('mode') as string;
    const utr = formData.get('utr') as string;
    const remarks = formData.get('remarks') as string;

    onUpdate({
      ...selectedBeneficiary,
      societyRegistrationAmount: amount,
      societyRegistrationDate: date,
      societyPaymentMode: mode,
      societyUTR: utr,
      societyRemarks: remarks,
      isSocietyMember: amount > 0,
      societyDepositPaid: amount > 0 
    });

    setSelectedId(null);
    setIsEditMode(false);
    alert("Record updated successfully.");
  };

  const startEdit = (bId: string) => {
    setSelectedId(bId);
    setIsEditMode(true);
  };

  return (
    <div className="space-y-6 md:space-y-10 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard label="Registered Members" value={stats.registered.toLocaleString('en-IN')} icon={<ShieldCheck className="text-emerald-500" />} color="bg-emerald-50/50 border-emerald-100" />
        <StatCard label="Total Received" value={formatINR(stats.collection)} icon={<IndianRupee className="text-indigo-600" />} color="bg-indigo-50/50 border-indigo-100" />
        <StatCard label="Pending Formation" value={stats.pending.toLocaleString('en-IN')} icon={<UserPlus className="text-amber-500" />} color="bg-amber-50/50 border-amber-100" />
        <StatCard label="Pending Fund" value={formatINR(stats.pendingFund)} icon={<AlertCircle className="text-rose-500" />} color="bg-rose-50/50 border-rose-100" />
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1 bg-white rounded-[40px] border border-slate-100 shadow-2xl overflow-hidden flex flex-col">
          <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-lg font-black text-slate-800 uppercase flex items-center">
              <Table className="w-5 h-5 mr-3 text-indigo-600" /> Society Audit Ledger
            </h3>
            <div className="relative flex-1 sm:w-48">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input 
                type="text" 
                name="societySearch"
                aria-label="Search society ledger"
                placeholder="Search ledger..." 
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs outline-none" 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
                autoComplete="off"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <tr><th className="px-8 py-4">Allottee</th><th className="px-8 py-4">Status</th><th className="px-8 py-4">Amount</th><th className="px-8 py-4">Dated / Mode</th><th className="px-8 py-4 text-right">Audit</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredList.map(b => (
                  <tr key={b.id} className="hover:bg-indigo-50/20">
                    <td className="px-8 py-5">
                      <p className="font-black text-slate-800">{b.name}</p>
                      <p className="text-[9px] text-slate-400">{b.project} • {b.building}-{b.flatNumber}</p>
                    </td>
                    <td className="px-8 py-5">
                        <span className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase ${b.isSocietyMember ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>{b.isSocietyMember ? 'Registered' : 'Pending'}</span>
                    </td>
                    <td className="px-8 py-5 font-black">{formatINR(b.societyRegistrationAmount || 0)}</td>
                    <td className="px-8 py-5">
                      <p className="font-bold">{formatDate(b.societyRegistrationDate)}</p>
                      <p className="text-[9px] text-slate-400 uppercase">{b.societyPaymentMode || '--'}</p>
                    </td>
                    <td className="px-8 py-5 text-right"><button onClick={() => startEdit(b.id)} className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl"><Edit3 size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="w-full lg:w-96">
          {selectedBeneficiary ? (
            <div className="bg-white p-8 rounded-[40px] border shadow-2xl animate-in slide-in-from-right-5">
              <div className="flex justify-between items-center mb-8">
                <h3 className="font-black text-slate-800 uppercase tracking-tight flex items-center">
                  <UserPlus className="mr-2 text-indigo-600" /> Society Protocol
                </h3>
                <button onClick={() => { setSelectedId(null); setIsEditMode(false); }}><X size={20} className="text-slate-300" /></button>
              </div>
              <form onSubmit={handleRegister} className="space-y-5">
                <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 mb-2">
                    <p className="text-[9px] font-black uppercase text-indigo-400 tracking-widest mb-1">Required Fee</p>
                    <p className="text-xl font-black text-indigo-900">{formatINR(currentFee)}</p>
                </div>
                <StepInput label="Payment Date" type="date" name="date" id="date" defaultValue={selectedBeneficiary.societyRegistrationDate || new Date().toISOString().split('T')[0]} />
                <div className="grid grid-cols-2 gap-4">
                  <StepInput label="Amount (₹)" type="number" name="amount" id="amount" defaultValue={selectedBeneficiary.societyRegistrationAmount || currentFee} />
                  <div className="space-y-1">
                    <label htmlFor="mode" className="text-[10px] font-black text-slate-400 uppercase">Mode</label>
                    <select name="mode" id="mode" defaultValue={selectedBeneficiary.societyPaymentMode || systemConfig.paymentModes[0]} className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-[10px] font-black outline-none">
                      {systemConfig.paymentModes.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
                <StepInput label="UTR / Ref Number" type="text" name="utr" id="utr" defaultValue={selectedBeneficiary.societyUTR || ""} />
                <button type="submit" className="w-full py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600">Finalize Member Record</button>
              </form>
            </div>
          ) : (
             <div className="bg-indigo-900 p-10 rounded-[40px] text-white">
                <h3 className="font-black text-indigo-400 mb-4 uppercase text-[10px]">Society Desk</h3>
                <p className="text-sm font-bold text-slate-300">Select an allottee to initialize membership registration. Fees are determined by project configuration.</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StepInput = ({ label, id, ...props }: any) => (
  <div className="space-y-1">
    <label htmlFor={id} className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</label>
    <input id={id} {...props} required className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:bg-white" />
  </div>
);

const StatCard = ({ label, value, icon, color }: any) => (
  <div className={`p-6 rounded-[32px] border shadow-sm flex items-center justify-between transition-all ${color}`}>
    <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p><p className="text-2xl font-black text-slate-800">{value}</p></div>
    <div className="p-4 bg-white rounded-2xl shadow-sm border border-white">{icon}</div>
  </div>
);
