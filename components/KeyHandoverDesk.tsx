
import React, { useState, useMemo } from 'react';
import { Beneficiary, BeneficiaryStatus, Unit, Project, UnitStatus } from '../types';
import { HandoverChecklist } from './HandoverChecklist';
import { Search, User, MapPin, Phone, FileText, Home, IndianRupee, RotateCcw, CheckCircle, Printer, Key, XCircle, Activity, ArrowLeft, ClipboardCheck, Clock, Download } from 'lucide-react';
// Import formatDate helper from utils instead of App
import { formatDate } from '../utils';

interface KeyHandoverDeskProps {
  beneficiaries: Beneficiary[];
  units: Unit[];
  projects: Project[];
  onUpdate: (b: Beneficiary) => void;
  onGeneratePossession: (b: Beneficiary) => void;
  onGenerateKeyHandover: (b: Beneficiary) => void;
  onGenerateConsent: (b: Beneficiary) => void;
  userRole: string;
  userName?: string; // New prop for audit
}

export const KeyHandoverDesk: React.FC<KeyHandoverDeskProps> = ({ 
  beneficiaries, 
  units, 
  projects, 
  onUpdate, 
  onGeneratePossession, 
  onGenerateKeyHandover, 
  onGenerateConsent,
  userRole,
  userName
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // LOGIC: Only show beneficiaries who have had their Possession Letter printed
  const eligibleBeneficiaries = useMemo(() => {
    return beneficiaries.filter(b => {
        // STRICT FILTER: Must have Possession Letter printed to appear in the list
        if (!b.possessionPrintDate) return false;
        
        // Remove Cancelled/Withdrawn unless Handover already happened (Historical record)
        const isCancelled = [BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status);
        if (isCancelled && !b.handoverDate) return false;

        return true;
    });
  }, [beneficiaries]);

  const stats = useMemo(() => {
    const given = eligibleBeneficiaries.filter(b => !!b.handoverDate).length;
    const pending = eligibleBeneficiaries.length - given;
    return { given, pending };
  }, [eligibleBeneficiaries]);

  const filteredList = eligibleBeneficiaries.filter(b => {
    const matchesSearch = 
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      b.applicationNumber.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const selectedBeneficiary = beneficiaries.find(b => b.id === selectedId);
  const selectedUnit = selectedBeneficiary ? units.find(u => u.id === selectedBeneficiary.unitId) : null;
  const selectedProject = selectedUnit ? projects.find(p => p.id === selectedUnit.projectId) : null;

  const handleExportHandover = () => {
      // UPDATED HEADERS TO MATCH INPUT FIELDS
      const headers = ["Beneficiary Name", "Application No", "Project", "Flat", "Possession Printed", "Physical Handover Date", "Handover Staff", "Visual Documentation Checked By", "Status"];
      const rows = filteredList.map(b => [
          `"${b.name}"`,
          b.applicationNumber,
          b.project,
          `${b.building}-${b.flatNumber}`,
          formatDate(b.possessionPrintDate),
          b.handoverDate ? formatDate(b.handoverDate) : 'Pending',
          b.handoverStaff || '-',
          b.handoverVisualDocCheckedBy || '-',
          b.status
      ]);
      
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Key_Handover_Register_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
  };

  return (
    <div className="flex flex-col h-full space-y-6 animate-in fade-in duration-500">
      {/* Handover Statistics Header */}
      <div className="flex justify-between items-end mb-2">
          <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center">
              <Key className="w-6 h-6 mr-3 text-indigo-600" /> Key Handover Desk
          </h2>
          {userRole === 'Admin' && (
            <button 
                onClick={handleExportHandover}
                className="flex items-center px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm text-indigo-600"
            >
                <Download size={14} className="mr-2" /> Export Handover Data
            </button>
          )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Eligible for Handover</p>
            <p className="text-2xl font-black text-slate-800">{eligibleBeneficiaries.length}</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><ClipboardCheck size={20} /></div>
        </div>
        <div className="bg-white p-6 rounded-[32px] border border-emerald-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase text-emerald-400 tracking-widest mb-1">Keys Given Counts</p>
            <p className="text-2xl font-black text-emerald-600">{stats.given}</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><CheckCircle size={20} /></div>
        </div>
        <div className="bg-white p-6 rounded-[32px] border border-amber-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase text-amber-400 tracking-widest mb-1">Pending Handover</p>
            <p className="text-2xl font-black text-amber-600">{stats.pending}</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl"><Clock size={20} /></div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row flex-1 bg-white rounded-[40px] shadow-2xl border border-slate-100 overflow-hidden">
        {/* Sidebar List */}
        <div className={`w-full lg:w-96 border-r border-slate-100 flex flex-col bg-slate-50/30 ${selectedId ? 'hidden lg:flex' : 'flex'}`}>
          <div className="p-8 border-b border-slate-100 bg-white">
            <div className="relative">
              <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-300" />
              <input
                type="text"
                name="search"
                aria-label="Search candidates"
                placeholder="Search candidates..."
                className="w-full pl-12 pr-6 py-3.5 border border-slate-200 bg-slate-50 rounded-2xl text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-inner"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {filteredList.length === 0 ? (
                <div className="p-10 text-center space-y-4">
                    <p className="text-xs font-bold text-slate-400 uppercase leading-relaxed">No candidates found.<br/><span className="text-[10px] font-medium italic">Handover is only enabled once a Possession Letter is printed.</span></p>
                </div>
            ) : filteredList.map(b => {
              const isCancelled = [BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status);
              return (
                <div 
                  key={b.id} 
                  onClick={() => setSelectedId(b.id)}
                  className={`p-6 cursor-pointer hover:bg-white transition-all border-b border-slate-50 relative overflow-hidden group ${selectedId === b.id ? 'bg-white ring-1 ring-inset ring-indigo-500/10' : ''} ${isCancelled ? 'bg-rose-50 hover:bg-rose-100' : ''}`}
                >
                  {selectedId === b.id && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-indigo-600"></div>}
                  <div className="flex justify-between items-start mb-2">
                      <div className="flex-1 min-w-0 pr-4">
                          <p className={`font-black text-sm md:text-base truncate tracking-tight ${isCancelled ? 'text-rose-700' : (selectedId === b.id ? 'text-indigo-900' : 'text-slate-800')}`}>{b.name}</p>
                          <p className={`text-[11px] font-mono mt-0.5 uppercase tracking-tighter ${isCancelled ? 'text-rose-400' : 'text-slate-400'}`}>{b.applicationNumber}</p>
                      </div>
                      {isCancelled ? (
                          <span className="text-[8px] font-black px-2 py-1 bg-rose-200 text-rose-700 rounded-lg uppercase tracking-widest shadow-sm">Cancelled</span>
                      ) : !!b.handoverDate ? (
                          <span className="text-[8px] font-black px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg uppercase tracking-widest shadow-sm">Issued</span>
                      ) : (
                          <span className="text-[8px] font-black px-2 py-1 bg-amber-100 text-amber-700 rounded-lg uppercase tracking-widest shadow-sm">Pending</span>
                      )}
                  </div>
                  <div className="flex items-center text-[10px] text-slate-400 font-bold uppercase">
                      <span className="truncate">{b.project}</span>
                      <span className="mx-2">•</span>
                      <span>{b.building}-{b.flatNumber}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Content Area */}
        <div className={`flex-1 bg-slate-50/50 p-8 overflow-y-auto ${selectedId ? 'block' : 'hidden lg:block'}`}>
          {selectedBeneficiary && selectedUnit ? (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                <button 
                    onClick={() => setSelectedId(null)} 
                    className="lg:hidden mb-4 flex items-center text-slate-500 font-bold text-xs"
                >
                    <ArrowLeft size={16} className="mr-1" /> Back to List
                </button>
                <div className="mb-8">
                    <h1 className="text-2xl font-black text-slate-800 mb-1">{selectedBeneficiary.name}</h1>
                    <div className="flex flex-wrap gap-4 text-xs font-bold text-slate-500 uppercase tracking-widest">
                        <span className="flex items-center"><Home size={14} className="mr-1.5 text-indigo-500" /> Unit {selectedUnit.buildingName}-{selectedUnit.flatNumber}</span>
                        <span className="flex items-center"><MapPin size={14} className="mr-1.5 text-indigo-500" /> {selectedProject?.name}</span>
                        <span className="flex items-center"><Phone size={14} className="mr-1.5 text-indigo-500" /> {selectedBeneficiary.contactNumber}</span>
                    </div>
                </div>
                <HandoverChecklist 
                    beneficiary={selectedBeneficiary}
                    onUpdate={onUpdate}
                    onGeneratePossession={onGeneratePossession}
                    onGenerateKeyHandover={onGenerateKeyHandover}
                    onGenerateConsent={onGenerateConsent}
                    userName={userName || 'Staff'} // Pass userName
                />
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-300">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-6 shadow-sm">
                    <Key size={40} className="opacity-20" />
                </div>
                <p className="text-sm font-black uppercase tracking-widest">Select an eligible candidate to proceed</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
