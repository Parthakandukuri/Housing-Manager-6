
import React, { useState, useMemo, useEffect } from 'react';
import { Beneficiary, Project, Building, BeneficiaryStatus } from '../types';
import { Users, Columns, Search, Download, MoreVertical } from 'lucide-react';
import { formatINR } from '../utils';

// Helper Component for Status Chips
const RegistryStatusChip = ({ label }: { label: string }) => {
    let style = "bg-slate-100 text-slate-500 border-slate-200";
    if (label === "Possession Issued") style = "bg-emerald-50 text-emerald-600 border-emerald-100";
    else if (label === "NOC Issued") style = "bg-blue-50 text-blue-600 border-blue-100";
    else if (label === "Allotment") style = "bg-indigo-50 text-indigo-600 border-indigo-100";
    else if (label === "Challan") style = "bg-amber-50 text-amber-600 border-amber-100";
    else if (label === "Rejected") style = "bg-rose-50 text-rose-600 border-rose-100";
    else if (label === "Matched") style = "bg-purple-50 text-purple-600 border-purple-100";

    return (
        <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[9px] font-black uppercase tracking-tight ${style}`}>
            <div className={`w-1.5 h-1.5 rounded-full ${style.split(' ')[1].replace('text-', 'bg-')}`}></div>
            {label}
        </div>
    );
};

interface BeneficiaryListProps {
    data: Beneficiary[];
    onSelect: (b: Beneficiary) => void;
    projects: Project[];
    buildings: Building[];
}

export const BeneficiaryList: React.FC<BeneficiaryListProps> = ({ data, onSelect, projects, buildings }) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Available Columns Definition
  const availableColumns = [
      { id: 'name', label: 'Beneficiary Name' },
      { id: 'app_no', label: 'Application Number' },
      { id: 'status', label: 'Current Status' },
      { id: 'project_flat', label: 'Project / Flat Number' },
      { id: 'contact', label: 'Contact Number' },
      { id: 'timeline', label: 'Timeline' },
      { id: 'paid', label: 'Paid Amount' },
      { id: 'sec_deposit', label: 'Security Deposit' },
      { id: 'flat_cost', label: 'Flat Cost (Only)' },
      { id: 'water_dep', label: 'Water Deposit' },
      { id: 'elec_dep', label: 'Electricity Deposit' },
      { id: 'flat_pending', label: 'Flat Pending Amount' },
      { id: 'total_pending', label: 'Total Pending Amount' },
      { id: 'actions', label: 'Actions' }
  ];

  // Initialize visible columns from LocalStorage if available, else default to all
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
      try {
          const saved = localStorage.getItem('ben_list_col_prefs');
          if (saved) return JSON.parse(saved);
      } catch(e) {
          console.warn("Failed to load column prefs", e);
      }
      return availableColumns.map(c => c.id);
  });

  const [showColumnSelector, setShowColumnSelector] = useState(false);

  // Persist column changes to LocalStorage
  useEffect(() => {
      localStorage.setItem('ben_list_col_prefs', JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  const toggleColumn = (id: string) => {
      if (visibleColumns.includes(id)) {
          setVisibleColumns(visibleColumns.filter(c => c !== id));
      } else {
          setVisibleColumns([...visibleColumns, id]);
      }
  };

  const filteredData = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return data;

    return data.filter(b => {
        const flatFull = `${b.building}-${b.flatNumber}`.toLowerCase();
        return (
            b.name.toLowerCase().includes(term) ||
            b.applicationNumber.toLowerCase().includes(term) ||
            b.contactNumber.toLowerCase().includes(term) ||
            b.flatNumber.toLowerCase().includes(term) ||
            b.building.toLowerCase().includes(term) ||
            flatFull.includes(term) ||
            b.project.toLowerCase().includes(term)
        );
    });
  }, [data, searchTerm]);

  const getRegistryStatus = (b: Beneficiary) => {
    if (b.status === BeneficiaryStatus.Rejected || b.status === BeneficiaryStatus.Withdrawn) return "Rejected";
    if (b.status === BeneficiaryStatus.PossessionGiven || b.possessionPrintDate) return "Possession Issued";
    if (b.nocDate) return "NOC Issued";
    if (b.allotmentPrintDate) return "Allotment"; 
    if (b.challanPrintDate) return "Challan";
    return "Matched";
  };

  const getTimeline = (b: Beneficiary) => {
    const dates = [
        b.challanPrintDate,
        b.allotmentPrintDate,
        b.nocDate,
        b.possessionPrintDate || b.handoverDate
    ].filter(Boolean).map(d => new Date(d!).getTime());

    if (dates.length === 0) return "--";
    const latest = Math.max(...dates);
    const diff = Math.floor((Date.now() - latest) / (1000 * 60 * 60 * 24));
    return `${diff} Days`;
  };

  const getFinancials = (b: Beneficiary) => {
      // Robust matching: Trim and lower case to ensure sync even if data input was messy
      const proj = projects.find(p => p.name.trim().toLowerCase() === b.project.trim().toLowerCase());
      const build = buildings.find(bl => 
          bl.projectId === proj?.id && 
          bl.name.trim().toLowerCase() === b.building.trim().toLowerCase()
      );

      const securityDeposit = proj?.securityDeposit || 0;
      const onlyFlatCost = proj?.onlyFlatCost || b.totalCost;
      
      // SYNC: Strictly pull from Inventory (Building) if available, fallback to beneficiary record only if inventory missing
      const waterDeposit = build?.waterDepositRate ?? b.waterDepositAmt ?? 0;
      const elecDeposit = build?.electricDepositRate ?? b.electricDepositAmt ?? 0;

      // Calculate Total to Collect from Inventory (Source of Truth)
      const totalToCollect = build?.totalFlatCostToCollect || (onlyFlatCost + waterDeposit + elecDeposit);

      const paid = b.sharePaid + b.waterPaid + b.elecPaid;
      const flatPending = Math.max(0, onlyFlatCost - b.sharePaid);
      const totalPending = Math.max(0, totalToCollect - paid);

      return { securityDeposit, onlyFlatCost, waterDeposit, elecDeposit, flatPending, totalPending, paid };
  };

  const handleExport = () => {
      const headers = visibleColumns.map(id => availableColumns.find(c => c.id === id)?.label || id);
      const rows = filteredData.map(b => {
          const fin = getFinancials(b);
          const rowData: Record<string, string> = {
              'name': `"${b.name}"`,
              'app_no': b.applicationNumber,
              'status': getRegistryStatus(b),
              'project_flat': `"${b.project} / ${b.building}-${b.flatNumber}"`,
              'contact': b.contactNumber,
              'timeline': getTimeline(b),
              'paid': fin.paid.toString(),
              'sec_deposit': fin.securityDeposit.toString(),
              'flat_cost': fin.onlyFlatCost.toString(),
              'water_dep': fin.waterDeposit.toString(),
              'elec_dep': fin.elecDeposit.toString(),
              'flat_pending': fin.flatPending.toString(),
              'total_pending': fin.totalPending.toString(),
              'actions': '-'
          };
          return visibleColumns.map(col => rowData[col]).join(',');
      });

      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Beneficiary_Export_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
  };

  return (
    <div className="bg-[#f0f2f5] flex-1 flex flex-col h-full overflow-hidden">
      <div className="bg-white px-6 py-4 border-b border-slate-200 shrink-0 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
             <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><Users size={20} /></div>
             <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Beneficiary Desk</h2>
          </div>
          <div className="flex items-center gap-4">
             <div className="relative">
                 <button
                    onClick={() => setShowColumnSelector(!showColumnSelector)}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all"
                 >
                     <Columns size={16} /> Columns
                 </button>
                 {showColumnSelector && (
                     <div className="absolute top-full right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-4 max-h-96 overflow-y-auto">
                         <div className="flex justify-between items-center mb-3">
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Toggle Columns</h4>
                            <button onClick={() => setShowColumnSelector(false)} className="text-xs text-indigo-600 font-bold hover:underline">Done</button>
                         </div>
                         <div className="space-y-2">
                             {availableColumns.map(col => (
                                 <label key={col.id} className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-50 p-1 rounded">
                                     <input
                                        type="checkbox"
                                        checked={visibleColumns.includes(col.id)}
                                        onChange={() => toggleColumn(col.id)}
                                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                     />
                                     {col.label}
                                 </label>
                             ))}
                         </div>
                     </div>
                 )}
             </div>

             <div className="relative">
                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                 <input
                     type="text"
                     placeholder="Search registry..."
                     className="w-64 pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:bg-white focus:border-indigo-500 transition-all"
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     autoComplete="off"
                 />
             </div>

             <button
                onClick={handleExport}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
             >
                 <Download size={16} /> Export Data
             </button>
          </div>
      </div>

      <div className="px-6 flex-1 overflow-hidden pt-6">
        <div className="bg-white border border-slate-200 rounded-xl h-full flex flex-col shadow-sm overflow-hidden">
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left border-collapse min-w-[1200px]">
              <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200">
                <tr>
                  {availableColumns.filter(c => visibleColumns.includes(c.id)).map(col => (
                      <th key={col.id} className="px-5 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider whitespace-nowrap">{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map((b: Beneficiary) => {
                  const fin = getFinancials(b);
                  return (
                    <tr key={b.id} className="hover:bg-indigo-50/30 group transition-all cursor-pointer" onClick={() => onSelect(b)}>
                        {visibleColumns.includes('name') && <td className="px-5 py-3.5 text-xs font-bold text-slate-700">{b.name}</td>}
                        {visibleColumns.includes('app_no') && <td className="px-5 py-3.5 text-xs font-mono text-slate-500">{b.applicationNumber}</td>}
                        {visibleColumns.includes('status') && <td className="px-5 py-3.5"><RegistryStatusChip label={getRegistryStatus(b)} /></td>}
                        {visibleColumns.includes('project_flat') && (
                            <td className="px-5 py-3.5">
                                <p className="text-[10px] font-black text-slate-600 uppercase">{b.project}</p>
                                <p className="text-[9px] text-slate-400 font-bold uppercase">{b.building}-{b.flatNumber}</p>
                            </td>
                        )}
                        {visibleColumns.includes('contact') && <td className="px-5 py-3.5 text-xs font-bold text-slate-600">{b.contactNumber}</td>}
                        {visibleColumns.includes('timeline') && <td className="px-5 py-3.5"><span className="text-[10px] font-black text-slate-600 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 uppercase">{getTimeline(b)}</span></td>}

                        {visibleColumns.includes('paid') && <td className="px-5 py-3.5 text-xs font-black text-indigo-600">{formatINR(fin.paid)}</td>}
                        {visibleColumns.includes('sec_deposit') && <td className="px-5 py-3.5 text-xs font-medium text-slate-600">{formatINR(fin.securityDeposit)}</td>}
                        {visibleColumns.includes('flat_cost') && <td className="px-5 py-3.5 text-xs font-medium text-slate-600">{formatINR(fin.onlyFlatCost)}</td>}
                        {visibleColumns.includes('water_dep') && <td className="px-5 py-3.5 text-xs font-medium text-slate-600">{formatINR(fin.waterDeposit)}</td>}
                        {visibleColumns.includes('elec_dep') && <td className="px-5 py-3.5 text-xs font-medium text-slate-600">{formatINR(fin.elecDeposit)}</td>}
                        {visibleColumns.includes('flat_pending') && <td className="px-5 py-3.5 text-xs font-bold text-rose-500">{formatINR(fin.flatPending)}</td>}
                        {visibleColumns.includes('total_pending') && <td className="px-5 py-3.5 text-xs font-black text-rose-600">{formatINR(fin.totalPending)}</td>}

                        {visibleColumns.includes('actions') && <td className="px-5 py-3.5 text-right"><button className="p-1.5 hover:bg-white rounded-lg text-slate-400"><MoreVertical size={16} /></button></td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="h-6"></div>
    </div>
  );
};
