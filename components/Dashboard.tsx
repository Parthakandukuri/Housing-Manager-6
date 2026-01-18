
import React, { useState, useMemo } from 'react';
import { 
  Activity, Landmark, Download, X, FileBadge, Stamp, Briefcase, CheckCircle2, 
  Key, FileWarning, Wallet, Coins, TrendingUp as TrendUpIcon, Target, Percent, 
  Clock, Home, Scale, BarChart3, ArrowRight, AlertOctagon, IndianRupee
} from 'lucide-react';
import { Beneficiary, Project, Building, Unit, BeneficiaryStatus } from '../types';
import { ZoomableAreaChart } from './ZoomableAreaChart';
import { formatINR, formatDate } from '../utils';

// --- SUB-COMPONENTS ---

const BankDetailModal = ({ bankName, beneficiaries, onClose }: { bankName: string, beneficiaries: Beneficiary[], onClose: () => void }) => {
    const downloadBankCSV = () => {
        const headers = ["App No", "Name", "Project", "Loan Amount", "ROI", "Tenure", "Loan Mode", "Contact"];
        const rows = beneficiaries.map(b => [
            b.applicationNumber, b.name, b.project, b.amountReceivedFromBank || 0, b.roi || 0, b.loanTenureYears || 0, b.loanMode || 'N/A', b.contactNumber
        ]);
        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Bank_Ledger_${bankName.replace(/\s+/g, '_')}.csv`;
        link.click();
    };

    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-5xl rounded-[48px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
                <div className="p-8 bg-indigo-600 text-white flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white/20 rounded-2xl"><Landmark size={24} /></div>
                        <div>
                            <h3 className="text-2xl font-black uppercase tracking-tight">{bankName} Cases</h3>
                            <p className="text-[10px] text-indigo-200 font-bold uppercase tracking-widest mt-1">Beneficiary Mortgage Portfolio</p>
                        </div>
                    </div>
                    <div className="flex gap-4">
                        <button onClick={downloadBankCSV} className="px-6 py-3 bg-white text-indigo-600 rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg hover:bg-slate-50 transition-all">
                            <Download size={14} className="mr-2" /> Download Bank Ledger
                        </button>
                        <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-2xl text-white transition-all"><X size={24} /></button>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-8">
                    <table className="w-full text-left text-[11px] font-bold">
                        <thead className="bg-slate-50 text-slate-400 uppercase tracking-widest border-b border-slate-100">
                            <tr>
                                <th className="px-6 py-4">Application</th>
                                <th className="px-6 py-4">Beneficiary</th>
                                <th className="px-6 py-4">Project</th>
                                <th className="px-6 py-4">Loan Amount</th>
                                <th className="px-6 py-4">ROI</th>
                                <th className="px-6 py-4">Tenure</th>
                                <th className="px-6 py-4">Type</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {beneficiaries.map(b => (
                                <tr key={b.id} className="hover:bg-indigo-50/20">
                                    <td className="px-6 py-4 font-mono text-slate-400">{b.applicationNumber}</td>
                                    <td className="px-6 py-4 font-black text-slate-800">{b.name}</td>
                                    <td className="px-6 py-4 uppercase text-slate-500">{b.project}</td>
                                    <td className="px-6 py-4 text-indigo-600 font-black">{formatINR(b.amountReceivedFromBank || 0)}</td>
                                    <td className="px-6 py-4">{b.roi || 0}%</td>
                                    <td className="px-6 py-4">{b.loanTenureYears || 0} Yrs</td>
                                    <td className="px-6 py-4"><span className="px-2 py-0.5 bg-slate-100 rounded-md text-[8px] uppercase">{b.loanMode || 'Home Loan'}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ label, value, total, color, icon, description }: any) => {
    const pct = Math.round((value / (total || 1)) * 100);
    const pending = Math.max(0, total - value);
    return (
        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-xl group hover:border-indigo-400 hover:shadow-indigo-50 transition-all duration-300 flex flex-col justify-between">
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <div className={`p-2.5 rounded-2xl text-white ${color} shadow-lg group-hover:scale-110 transition-transform`}>{icon}</div>
                    <div>
                        <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest truncate block leading-none">{label}</span>
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter mt-1">{description}</p>
                    </div>
                </div>
                <div className="flex items-baseline justify-between mt-6">
                    <p className="text-4xl font-black text-slate-800 tracking-tighter">{value}</p>
                    <div className="text-right">
                        <span className="text-sm font-black text-indigo-600">{pct}%</span>
                        <p className="text-[8px] font-bold text-slate-400 uppercase leading-none mt-0.5">{pending} Pending</p>
                        <div className="w-12 h-1 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                            <div className={`h-full ${color}`} style={{ width: `${pct}%` }}></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const AnalyticsCard = ({ label, value, sub, icon }: any) => (
    <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-2xl flex flex-col group hover:border-indigo-400 hover:shadow-indigo-50 transition-all duration-500 min-h-[240px]">
        <div className="flex justify-between items-start">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">{label}</span>
            <div className="p-3 bg-slate-50 rounded-2xl group-hover:bg-indigo-50 group-hover:scale-110 transition-all duration-500">{icon}</div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center py-4">
            <p className="text-5xl font-black text-slate-900 tracking-tighter leading-none mb-4 drop-shadow-sm">{value}</p>
            <p className="text-[11px] text-slate-400 font-extrabold uppercase tracking-[0.25em] leading-none opacity-60">{sub}</p>
        </div>
    </div>
);

// --- MAIN DASHBOARD COMPONENT ---

interface DashboardProps {
    beneficiaries: Beneficiary[];
    units: Unit[];
    projects: Project[];
    buildings: Building[];
    onSelectBeneficiary: (b: Beneficiary) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ beneficiaries, units, projects, buildings, onSelectBeneficiary }) => {
  const [selectedProjectName, setSelectedProjectName] = useState<string>('All');
  const [selectedBank, setSelectedBank] = useState<string | null>(null);

  const filteredBens = useMemo(() => {
      return selectedProjectName === 'All' ? beneficiaries : beneficiaries.filter(b => b.project === selectedProjectName);
  }, [beneficiaries, selectedProjectName]);

  const stats = useMemo(() => {
    const challanCount = filteredBens.filter(b => !!b.challanPrintDate).length;
    const allotmentCount = filteredBens.filter(b => !!b.allotmentPrintDate).length;
    const nocCount = filteredBens.filter(b => !!b.nocDate).length;
    const fullPaymentCount = filteredBens.filter(b => b.sharePaid >= b.totalCost).length;
    // Robust Possession Count: Check Status OR Handover Date
    const possessionCount = filteredBens.filter(b => b.status === BeneficiaryStatus.PossessionGiven || !!b.handoverDate || !!b.possessionPrintDate).length;
    const demandCount = filteredBens.filter(b => (b.demandNoticePrintCount || 0) > 0).length;

    return {
        challanCount, allotmentCount, nocCount, fullPaymentCount, possessionCount, demandCount,
        total: filteredBens.length
    };
  }, [filteredBens]);

  const financialAnalytics = useMemo(() => {
      const received = filteredBens.reduce((acc, b) => acc + (b.sharePaid || 0) + (b.waterPaid || 0) + (b.elecPaid || 0), 0);
      const totalCostDue = filteredBens.reduce((acc, b) => acc + (b.totalCost || 0) + (b.waterDepositAmt || 0) + (b.electricDepositAmt || 0), 0);
      const pending = Math.max(0, totalCostDue - received);

      // --- MULTI-SERIES TREND LOGIC ---
      const colors = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];
      
      // 1. Identify start date across ALL relevant data to ensure synchronized timeline
      let minDate = new Date();
      let hasData = false;
      const relevantBens = selectedProjectName === 'All' ? beneficiaries : filteredBens;

      relevantBens.forEach(b => {
          b.paymentHistory?.forEach(p => {
              const d = new Date(p.date);
              if (!isNaN(d.getTime())) {
                  if (d < minDate) minDate = d;
                  hasData = true;
              }
          });
      });

      // Default start if no data
      if (!hasData) {
          minDate = new Date();
          minDate.setDate(minDate.getDate() - 30); 
      }

      // Generate Timeline: MinDate -> Today (Fixed Timezone Issue)
      const today = new Date();
      const dateRange: string[] = [];
      let currentDate = new Date(minDate);
      // Reset to noon to avoid DST/TZ boundary shifts
      currentDate.setHours(12, 0, 0, 0);
      const endDate = new Date(today);
      endDate.setHours(12, 0, 0, 0);

      while (currentDate <= endDate) {
          // Manually construct YYYY-MM-DD to ensure local time match
          const y = currentDate.getFullYear();
          const m = String(currentDate.getMonth() + 1).padStart(2, '0');
          const d = String(currentDate.getDate()).padStart(2, '0');
          dateRange.push(`${y}-${m}-${d}`);
          
          currentDate.setDate(currentDate.getDate() + 1);
      }

      const generateSeriesData = (bens: Beneficiary[]) => {
          const dailyMap: Record<string, number> = {};
          bens.forEach(b => {
              b.paymentHistory?.forEach(p => {
                  if(p.date) {
                      // CRITICAL FIX: Normalizing payment dates to Local Time (YYYY-MM-DD)
                      // Do NOT use toISOString() on p.date directly as it may shift the day if p.date is a local date string.
                      let dateKey = '';
                      const d = new Date(p.date);
                      if (!isNaN(d.getTime())) {
                          const year = d.getFullYear();
                          const month = String(d.getMonth() + 1).padStart(2, '0');
                          const day = String(d.getDate()).padStart(2, '0');
                          dateKey = `${year}-${month}-${day}`;
                      }

                      if (dateKey) {
                          dailyMap[dateKey] = (dailyMap[dateKey] || 0) + p.amount;
                      }
                  }
              });
          });

          let runningTotal = 0;
          return dateRange.map(date => {
              runningTotal += (dailyMap[date] || 0);
              return { date, amount: runningTotal };
          });
      };

      let series = [];

      if (selectedProjectName === 'All') {
          // Generate one series per project
          series = projects.map((p, idx) => ({
              name: p.name,
              color: colors[idx % colors.length],
              data: generateSeriesData(beneficiaries.filter(b => b.project === p.name))
          }));
      } else {
          // Single series for selected project
          series = [{
              name: selectedProjectName,
              color: '#4f46e5',
              data: generateSeriesData(filteredBens)
          }];
      }

      return { received, pending, series };
  }, [filteredBens, selectedProjectName, beneficiaries, projects]);

  const bankAnalytics = useMemo(() => {
      const mortgaged = filteredBens.filter(b => !!b.bankName);
      if (mortgaged.length === 0) return { avgLoan: 0, avgRoi: 0, avgTenure: 0, homeLoans: 0, mortgageLoans: 0, banks: [] };

      const totalLoan = mortgaged.reduce((acc, b) => acc + (b.amountReceivedFromBank || 0), 0);
      const totalRoi = mortgaged.reduce((acc, b) => acc + (b.roi || 0), 0);
      const totalTenure = mortgaged.reduce((acc, b) => acc + (b.loanTenureYears || 0), 0);

      const bankGroups: Record<string, number> = {};
      mortgaged.forEach(b => {
          if (b.bankName) bankGroups[b.bankName] = (bankGroups[b.bankName] || 0) + 1;
      });

      return {
          avgLoan: totalLoan / mortgaged.length,
          avgRoi: totalRoi / mortgaged.length,
          avgTenure: totalTenure / mortgaged.length,
          homeLoans: mortgaged.filter(b => b.loanMode === 'Home Loan').length,
          mortgageLoans: mortgaged.filter(b => b.loanMode === 'Mortgage Loan').length,
          banks: Object.entries(bankGroups).map(([name, count]) => ({ name, count })).sort((a,b) => b.count - a.count)
      };
  }, [filteredBens]);

  const downloadGlobalBankAnalytics = () => {
      const headers = ["Bank Name", "Active Case Count", "Share of Portfolio (%)"];
      const totalCases = bankAnalytics.banks.reduce((acc, b) => acc + b.count, 0);
      const rows = bankAnalytics.banks.map(b => [
          b.name,
          b.count,
          ((b.count / (totalCases || 1)) * 100).toFixed(2)
      ]);
      const csvContent = [
          ["Bank Loan Analytics Summary", `Generated: ${new Date().toLocaleString()}`].join(','),
          ["Total Bank Cases", totalCases].join(','),
          ["Avg Loan Amount", formatINR(bankAnalytics.avgLoan)].join(','),
          ["Avg ROI", `${bankAnalytics.avgRoi.toFixed(2)}%`].join(','),
          ["Avg Tenure", `${bankAnalytics.avgTenure.toFixed(1)} Years`].join(','),
          [],
          headers.join(','),
          ...rows.map(r => r.join(','))
      ].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Global_Bank_Loan_Analytics_${selectedProjectName}.csv`;
      link.click();
  };

  const delayedAllottees = useMemo(() => {
    const delinquents: any[] = [];
    const now = Date.now();

    for (const b of filteredBens) {
      // Find Project Config for specific deadlines
      const proj = projects.find(p => p.name === b.project);
      if (!proj) continue; // Skip if project config missing

      // CHECK 1: Challan Delinquency (Booking Amount)
      if (b.challanPrintDate) {
          const bookingTarget = proj.challanAmount || (b.totalCost * 0.1);
          const deadlineDays = proj.challanDeadlineDays || 15;
          const printDate = new Date(b.challanPrintDate).getTime();
          const dueTimestamp = printDate + (deadlineDays * 24 * 60 * 60 * 1000);
          
          if (now > dueTimestamp && b.sharePaid < bookingTarget) {
              const overdueDays = Math.floor((now - dueTimestamp) / (1000 * 60 * 60 * 24));
              delinquents.push({
                  ...b,
                  delinquencyType: 'Booking Challan',
                  triggerDate: b.challanPrintDate,
                  overdueDays,
                  pendingAmount: bookingTarget - b.sharePaid
              });
              continue; // If delinquent on booking, stop here (highest priority)
          }
      }

      // CHECK 2: Installment Delinquency (Remaining Cost)
      // Logic: Countdown starts from Allotment Letter Print Date
      if (b.allotmentPrintDate && proj.installments && proj.installments.length > 0) {
          const allotmentDate = new Date(b.allotmentPrintDate).getTime();
          const bookingAmt = proj.challanAmount || (b.totalCost * 0.1);
          
          let cumulativeTarget = bookingAmt;

          for (let i = 0; i < proj.installments.length; i++) {
              const inst = proj.installments[i];
              cumulativeTarget += inst.amount;
              const dueTimestamp = allotmentDate + (inst.deadlineDays * 24 * 60 * 60 * 1000);

              if (now > dueTimestamp && b.sharePaid < cumulativeTarget) {
                  const overdueDays = Math.floor((now - dueTimestamp) / (1000 * 60 * 60 * 24));
                  delinquents.push({
                      ...b,
                      delinquencyType: `Installment #${i + 1}`,
                      triggerDate: b.allotmentPrintDate,
                      overdueDays,
                      pendingAmount: cumulativeTarget - b.sharePaid
                  });
                  break; // Stop at the first overdue installment
              }
          }
      }
    }
    
    // Return top 50 delinquent cases sorted by overdue days desc
    return delinquents.sort((a,b) => b.overdueDays - a.overdueDays).slice(0, 50);
  }, [filteredBens, projects]);

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h2 className="text-4xl font-black text-slate-800 uppercase tracking-tighter">Command Center</h2>
            <p className="text-xs text-slate-400 font-bold uppercase mt-2 tracking-widest flex items-center">
              <Activity className="w-3 h-3 mr-2 text-indigo-600" /> Beneficiary Management & Delinquency Monitoring
            </p>
          </div>
          <div className="flex bg-white p-1.5 rounded-[24px] border border-slate-100 shadow-xl overflow-x-auto no-scrollbar">
              <button
                onClick={() => setSelectedProjectName('All')}
                className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${selectedProjectName === 'All' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
              >
                All Schemes
              </button>
              {projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedProjectName(p.name)}
                    className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${selectedProjectName === p.name ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    {p.name}
                  </button>
              ))}
          </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
          <StatCard label="Challans" value={stats.challanCount} total={stats.total} color="bg-amber-500" icon={<FileBadge size={18} />} description="Booking phase" />
          <StatCard label="Allotments" value={stats.allotmentCount} total={stats.total} color="bg-indigo-600" icon={<Stamp size={18} />} description="Formal allocation" />
          <StatCard label="Bank NoC" value={stats.nocCount} total={stats.total} color="bg-blue-500" icon={<Briefcase size={18} />} description="Loan processing" />
          <StatCard label="100% Paid" value={stats.fullPaymentCount} total={stats.total} color="bg-emerald-500" icon={<CheckCircle2 size={18} />} description="Fully settled" />
          <StatCard label="Physical" value={stats.possessionCount} total={stats.total} color="bg-slate-900" icon={<Key size={18} />} description="Handover issued" />
          <StatCard label="Demands" value={stats.demandCount} total={stats.total} color="bg-rose-500" icon={<FileWarning size={18} />} description="Notices sent" />
      </div>

      <div className="space-y-6">
          <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center">
                  <Wallet className="w-5 h-5 mr-3 text-indigo-600" /> Financial Progress
              </h3>
              <span className="text-[10px] font-black text-slate-400 bg-white px-3 py-1 rounded-full border border-slate-100 uppercase tracking-widest">Revenue Flow Analysis</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 grid grid-cols-1 gap-6">
                  <AnalyticsCard label="Total Received" value={formatINR(financialAnalytics.received)} sub="Net Capital Collected" icon={<IndianRupee className="text-emerald-600" />} />
                  <AnalyticsCard label="Total Pending" value={formatINR(financialAnalytics.pending)} sub="Outstanding Liability" icon={<Coins className="text-rose-600" />} />
              </div>
              <div className="lg:col-span-2 bg-white rounded-[40px] border border-slate-100 shadow-2xl overflow-hidden p-8 flex flex-col">
                  <div className="flex justify-between items-center mb-8">
                      <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Daywise Finance progress</p>
                          <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">Cumulative Growth Tracking</h4>
                      </div>
                      <div className="text-indigo-600 w-5 h-5"><TrendUpIcon /></div>
                  </div>
                  <div className="flex-1 min-h-[300px] overflow-hidden">
                    <ZoomableAreaChart series={financialAnalytics.series} />
                  </div>
              </div>
          </div>
      </div>

      <div className="space-y-6">
          <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center">
                  <Landmark className="w-5 h-5 mr-3 text-indigo-600" /> Bank Loan Analytics
              </h3>
              <span className="text-[10px] font-black text-slate-400 bg-white px-3 py-1 rounded-full border border-slate-100 uppercase tracking-widest">Global Portfolio Health</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              <AnalyticsCard label="Avg Outlay" value={formatINR(bankAnalytics.avgLoan)} sub="Avg Loan / Allottee" icon={<Target className="text-indigo-600" />} />
              <AnalyticsCard label="Yield Index" value={`${bankAnalytics.avgRoi.toFixed(2)}%`} sub="Avg Interest Rate" icon={<Percent className="text-emerald-600" />} />
              <AnalyticsCard label="Duration" value={`${bankAnalytics.avgTenure.toFixed(1)} Yrs`} sub="Avg Loan Tenure" icon={<Clock className="text-amber-600" />} />
              <AnalyticsCard label="Home Loans" value={bankAnalytics.homeLoans} sub="Total Home Count" icon={<Home className="text-indigo-500" />} />
              <AnalyticsCard label="Mortgages" value={bankAnalytics.mortgageLoans} sub="Total Mortgage Count" icon={<Scale className="text-amber-500" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 bg-white rounded-[40px] border border-slate-100 shadow-2xl overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Partner Institutions</p>
                      <button onClick={downloadGlobalBankAnalytics} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" title="Download Analytics CSV">
                          <Download size={14} />
                      </button>
                  </div>
                  <div className="flex-1 overflow-y-auto max-h-[350px] no-scrollbar">
                      {bankAnalytics.banks.length === 0 ? (
                          <div className="p-10 text-center text-slate-300 italic text-xs">No active loan cases found.</div>
                      ) : bankAnalytics.banks.map((bank, idx) => (
                          <div
                            key={idx}
                            onClick={() => setSelectedBank(bank.name)}
                            className="p-5 border-b border-slate-50 flex items-center justify-between hover:bg-indigo-50/50 cursor-pointer transition-all group"
                          >
                              <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                      <Landmark size={18} />
                                  </div>
                                  <div>
                                      <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{bank.name}</p>
                                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">{bank.count} Linked Allottees</p>
                                  </div>
                              </div>
                              <ArrowRight size={14} className="text-slate-200 group-hover:text-indigo-600 transition-all" />
                          </div>
                      ))}
                  </div>
              </div>

              <div className="lg:col-span-2 bg-white rounded-[40px] border border-slate-100 shadow-2xl overflow-hidden p-10">
                  <div className="flex justify-between items-center mb-10">
                      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center">
                        <BarChart3 className="w-5 h-5 mr-3 text-indigo-600" /> Physical Possession Saturation
                      </h3>
                  </div>
                  <div className="space-y-8">
                      {(selectedProjectName === 'All' ? projects : projects.filter(p => p.name === selectedProjectName)).map((p) => {
                          // Robust Possession Sync: Check status OR handover date
                          const count = beneficiaries.filter(b => b.project === p.name && (b.status === BeneficiaryStatus.PossessionGiven || !!b.handoverDate)).length;
                          const progress = (count / (p.totalUnits || 1)) * 100;

                          return (
                              <div key={p.id} className="space-y-3">
                                  <div className="flex justify-between items-end">
                                      <div>
                                          <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{p.schemeType}</p>
                                          <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">{p.name}</h4>
                                      </div>
                                      <div className="text-right">
                                          <p className="text-xs font-black text-slate-800">{count} / {p.totalUnits}</p>
                                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Units Occupied</p>
                                      </div>
                                  </div>
                                  <div className="h-4 w-full bg-slate-50 rounded-full border border-slate-100 overflow-hidden shadow-inner">
                                      <div className="h-full bg-indigo-600 transition-all duration-1000 ease-out shadow-lg" style={{ width: `${progress}%` }}></div>
                                  </div>
                              </div>
                          )
                      })}
                  </div>
              </div>
          </div>
      </div>

      <div className="bg-white rounded-[48px] border border-slate-100 shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6">
          <div className="p-8 border-b border-slate-50 bg-rose-50/30 flex justify-between items-center">
              <div>
                  <h3 className="text-xl font-black text-rose-800 uppercase flex items-center tracking-tight">
                      <AlertOctagon className="w-6 h-6 mr-3 text-rose-600" /> Delinquency Alert Ledger
                  </h3>
                  <p className="text-[10px] text-rose-400 font-bold uppercase tracking-widest mt-1 italic">Candidates exceeding project-specific payment windows</p>
              </div>
              <div className="px-4 py-2 bg-rose-600 text-white rounded-2xl text-[10px] font-black uppercase shadow-lg shadow-rose-100">
                  {delayedAllottees.length} High-Risk Cases
              </div>
          </div>
          <div className="overflow-x-auto">
              <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                          <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Beneficiary / Flat</th>
                          <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Trigger Date</th>
                          <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Overdue Stage</th>
                          <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Pending Amount</th>
                          <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                          <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                      {delayedAllottees.length === 0 ? (
                          <tr><td colSpan={6} className="px-8 py-10 text-center text-slate-300 italic">No delinquency detected in active batches.</td></tr>
                      ) : delayedAllottees.map((b) => (
                          <tr key={b.id} className="hover:bg-rose-50/20 group transition-all cursor-pointer" onClick={() => onSelectBeneficiary(b)}>
                              <td className="px-8 py-5">
                                  <p className="font-black text-slate-800 text-sm">{b.name}</p>
                                  <p className="text-[10px] text-slate-400 font-mono">{b.project} • {b.building}-{b.flatNumber}</p>
                              </td>
                              <td className="px-8 py-5">
                                  <p className="text-xs font-bold text-slate-500">{formatDate(b.triggerDate)}</p>
                                  <p className="text-[9px] font-black text-slate-400 uppercase">Trigger Event</p>
                              </td>
                              <td className="px-8 py-5">
                                  <div className="flex flex-col">
                                      <span className="font-bold text-xs text-rose-700">{b.delinquencyType}</span>
                                      <span className="text-[9px] text-rose-400 uppercase font-black">Overdue by {b.overdueDays} Days</span>
                                  </div>
                              </td>
                              <td className="px-8 py-5 text-sm font-black text-rose-600">{formatINR(b.pendingAmount)}</td>
                              <td className="px-8 py-5">
                                  <span className="px-3 py-1 bg-rose-100 text-rose-700 rounded-lg text-[9px] font-black uppercase tracking-tighter">Action Required</span>
                              </td>
                              <td className="px-8 py-5 text-right">
                                  <button className="p-2 bg-white border border-slate-200 rounded-xl group-hover:bg-rose-600 group-hover:text-white transition-all shadow-sm">
                                      <ArrowRight size={16} />
                                  </button>
                              </td>
                          </tr>
                      ))}
                  </tbody>
              </table>
          </div>
      </div>

      {selectedBank && (
          <BankDetailModal
            bankName={selectedBank}
            beneficiaries={filteredBens.filter(b => b.bankName === selectedBank)}
            onClose={() => setSelectedBank(null)}
          />
      )}
    </div>
  );
};
