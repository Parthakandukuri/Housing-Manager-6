

import React, { useState, useMemo } from 'react';
import { Beneficiary, PaymentRecord, PaymentType } from '../types';
import { 
  FileUp, Search, Calendar, CreditCard, CheckCircle2, AlertCircle, 
  Download, Trash2, Save, FileSpreadsheet, Activity, IndianRupee, 
  History, User, ArrowRight, Table, RefreshCw, X, Landmark, Tag, ArrowLeft
} from 'lucide-react';
import { formatINR } from '../utils';

interface FinancialModuleProps {
    beneficiaries: Beneficiary[];
    onUpdateBeneficiaries: (updatedList: Beneficiary[]) => void;
}

interface RawTransaction {
    accountId: string;
    transactionId: string;
    dateTime: string;
    vid: string;
    amount: number;
    utr: string;
    remarks: string;
    type: PaymentType;
    isDuplicate?: boolean;
}

export const FinancialModule: React.FC<FinancialModuleProps> = ({ beneficiaries, onUpdateBeneficiaries }) => {
    const [rawInput, setRawInput] = useState('');
    const [parsedData, setParsedData] = useState<RawTransaction[]>([]);
    const [isReconciling, setIsReconciling] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [batchType, setBatchType] = useState<PaymentType>('Share');
    
    // New State for Ledger View
    const [viewMode, setViewMode] = useState<'ingest' | 'ledger'>('ingest');
    const [ledgerSearch, setLedgerSearch] = useState('');

    // Helper to safely parse dates (DD/MM/YYYY or YYYY-MM-DD or default)
    const safeParseDate = (dateStr: string) => {
        if (!dateStr) return new Date().toISOString();
        // Try DD/MM/YYYY format common in Indian Banking
        const dmyMatch = dateStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(.*)$/);
        if (dmyMatch) {
            const day = dmyMatch[1].padStart(2, '0');
            const month = dmyMatch[2].padStart(2, '0');
            const year = dmyMatch[3];
            const time = dmyMatch[4] || '';
            // Return ISO format YYYY-MM-DDTHH:mm:ss
            return `${year}-${month}-${day}${time.trim() ? 'T' + time.trim() : 'T12:00:00'}`;
        }
        // Fallback to standard JS parse
        const parsed = new Date(dateStr);
        return !isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
    };

    const handleParse = () => {
        const rows = rawInput.trim().split('\n');
        if (rows.length < 2) return; 

        // Collect all existing UTRs for duplicate checking
        const existingUTRs = new Set<string>();
        beneficiaries.forEach(b => {
            b.paymentHistory.forEach(p => existingUTRs.add(p.transactionId.toLowerCase().trim()));
        });

        const data: RawTransaction[] = rows.slice(1).map(row => {
            const cols = row.split(/\t|,|;/);
            const utr = cols[5]?.trim() || '';
            const amount = parseFloat(cols[4]?.replace(/[₹,]/g, '') || '0');
            
            return {
                accountId: cols[0]?.trim() || '',
                transactionId: cols[1]?.trim() || '',
                dateTime: safeParseDate(cols[2]?.trim()),
                vid: cols[3]?.trim() || '',
                amount: amount,
                utr: utr,
                remarks: cols[6]?.trim() || '',
                type: batchType,
                isDuplicate: existingUTRs.has(utr.toLowerCase())
            };
        });

        setParsedData(data);
        setShowPreview(true);
    };

    const handleCommit = () => {
        const validTransactions = parsedData.filter(t => !t.isDuplicate);
        
        if (validTransactions.length === 0) {
            alert("No valid new transactions to commit. All entries are duplicates.");
            return;
        }

        if (!window.confirm(`Commit ${validTransactions.length} valid transactions as ${batchType} payments? (${parsedData.length - validTransactions.length} duplicates skipped)`)) return;
        
        setIsReconciling(true);
        const updatedBeneficiaries = beneficiaries.map(b => {
            const matches = validTransactions.filter(t => t.vid === b.virtualAccountId);
            if (matches.length === 0) return b;

            const newPayments: PaymentRecord[] = matches.map(t => ({
                // CRITICAL: Deterministic ID based on UTR. 
                // This ensures that if the DB already has this UTR, it will be skipped by ON CONFLICT logic
                id: `PAY-${t.utr.replace(/[^a-zA-Z0-9]/g, '')}`, 
                beneficiaryId: b.id,
                virtualAccountId: b.virtualAccountId,
                accountId: t.accountId,
                transactionId: t.utr,
                type: batchType,
                amount: t.amount,
                date: t.dateTime.split('T')[0],
                time: t.dateTime.split('T')[1]?.substring(0,8) || '12:00:00',
                status: 'Verified',
                remarks: t.remarks
            }));

            const additionalAmt = matches.reduce((acc, t) => acc + t.amount, 0);
            
            const newSharePaid = batchType === 'Share' ? b.sharePaid + additionalAmt : b.sharePaid;
            const newWaterPaid = batchType === 'WaterDeposit' ? b.waterPaid + additionalAmt : b.waterPaid;
            const newElecPaid = batchType === 'ElectricDeposit' ? b.elecPaid + additionalAmt : b.elecPaid;

            return {
                ...b,
                sharePaid: newSharePaid,
                waterPaid: newWaterPaid,
                elecPaid: newElecPaid,
                paidAmount: newSharePaid + newWaterPaid + newElecPaid,
                paymentHistory: [...b.paymentHistory, ...newPayments]
            };
        });

        onUpdateBeneficiaries(updatedBeneficiaries);
        
        setTimeout(() => {
            setIsReconciling(false);
            setRawInput('');
            setParsedData([]);
            setShowPreview(false);
            alert("Batch reconciliation successful. Ledger updated.");
        }, 1000);
    };

    const handleDownloadAll = () => {
        // Flatten all transactions from all beneficiaries
        const allTransactions: any[] = [];
        beneficiaries.forEach(b => {
            b.paymentHistory.forEach(p => {
                allTransactions.push({
                    beneficiaryName: b.name,
                    appNo: b.applicationNumber,
                    project: b.project,
                    unit: `${b.building}-${b.flatNumber}`,
                    ...p
                });
            });
        });

        const headers = ["Beneficiary", "App No", "Project", "Unit", "Type", "Amount", "Date", "UTR", "VID", "Status", "Remarks"];
        const rows = allTransactions.map(t => [
            `"${t.beneficiaryName}"`,
            t.appNo,
            t.project,
            t.unit,
            t.type,
            t.amount,
            t.date,
            t.transactionId,
            t.virtualAccountId,
            t.status,
            `"${t.remarks || ''}"`
        ]);

        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Master_Financial_Ledger_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    const reconciliationSummary = useMemo(() => {
        let totalReceived = 0;
        let mappedCount = 0;
        let duplicateCount = 0;
        parsedData.forEach(t => {
            if (t.isDuplicate) {
                duplicateCount++;
            } else {
                totalReceived += t.amount;
                if (beneficiaries.find(b => b.virtualAccountId === t.vid)) mappedCount++;
            }
        });
        return { totalReceived, mappedCount, duplicateCount };
    }, [parsedData, beneficiaries]);

    // --- AGGREGATED LEDGER LOGIC ---
    const aggregatedLedger = useMemo(() => {
        const all: any[] = [];
        beneficiaries.forEach(b => {
            if (b.paymentHistory) {
                b.paymentHistory.forEach(p => {
                    all.push({
                        ...p,
                        beneficiaryName: b.name,
                        applicationNumber: b.applicationNumber,
                        project: b.project,
                        unit: `${b.building}-${b.flatNumber}`
                    });
                });
            }
        });
        return all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [beneficiaries]);

    const filteredLedger = useMemo(() => {
        const term = ledgerSearch.toLowerCase();
        if (!term) return aggregatedLedger;
        return aggregatedLedger.filter(t => 
            t.transactionId.toLowerCase().includes(term) ||
            t.beneficiaryName.toLowerCase().includes(term) ||
            t.applicationNumber.toLowerCase().includes(term) ||
            t.amount.toString().includes(term) ||
            t.type.toLowerCase().includes(term)
        );
    }, [aggregatedLedger, ledgerSearch]);

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl">
                <div>
                    <h2 className="text-2xl font-black text-slate-800 flex items-center tracking-tight">
                        <IndianRupee className="mr-3 text-indigo-600" /> Financial Workbench
                    </h2>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Multi-Stage Closure Management</p>
                </div>
                <div className="flex gap-4">
                    {/* NEW: View Ledger Button */}
                    {viewMode === 'ingest' ? (
                        <button 
                            onClick={() => setViewMode('ledger')}
                            className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-[10px] font-black uppercase flex items-center shadow-sm hover:bg-slate-50 transition-all"
                        >
                            <Table size={16} className="mr-2" /> View Ledger
                        </button>
                    ) : (
                        <button 
                            onClick={() => setViewMode('ingest')}
                            className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-[10px] font-black uppercase flex items-center shadow-sm hover:bg-slate-50 transition-all"
                        >
                            <ArrowLeft size={16} className="mr-2" /> Back to Ingestion
                        </button>
                    )}

                    <button 
                        onClick={handleDownloadAll}
                        className="px-6 py-3 bg-white border border-indigo-100 text-indigo-600 rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg hover:bg-indigo-50 transition-all"
                    >
                        <Download size={16} className="mr-2" /> Download All Finance Data
                    </button>
                    
                    {!showPreview && viewMode === 'ingest' && (
                        <div className="bg-slate-50 p-1.5 rounded-2xl border border-slate-100 flex gap-1">
                            {(['Share', 'WaterDeposit', 'ElectricDeposit'] as PaymentType[]).map(type => (
                                <button 
                                    key={type}
                                    onClick={() => setBatchType(type)}
                                    className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${batchType === type ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    {type.replace('Deposit', '')}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {viewMode === 'ledger' ? (
                // --- FULL LEDGER VIEW ---
                <div className="bg-white rounded-[40px] border border-slate-100 shadow-2xl overflow-hidden flex flex-col h-[700px] animate-in slide-in-from-bottom-4">
                    <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center">
                            <Table className="w-5 h-5 mr-3 text-indigo-600" /> Master Transaction List ({filteredLedger.length})
                        </h3>
                        <div className="relative w-96">
                            <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                            <input 
                                type="text" 
                                id="ledgerSearch"
                                name="ledgerSearch"
                                placeholder="Search by UTR, Name, Amount, Type..." 
                                className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all shadow-sm"
                                value={ledgerSearch}
                                onChange={(e) => setLedgerSearch(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        <table className="w-full text-left">
                            <thead className="sticky top-0 bg-slate-50 border-b border-slate-100 z-10 shadow-sm">
                                <tr>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Beneficiary / Unit</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Type</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Transaction Ref (UTR)</th>
                                    <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {filteredLedger.map((t, i) => (
                                    <tr key={i} className="hover:bg-slate-50 transition-all group">
                                        <td className="px-8 py-4 text-xs font-bold text-slate-600">
                                            {new Date(t.date).toLocaleDateString('en-IN')}
                                        </td>
                                        <td className="px-8 py-4">
                                            <p className="text-xs font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{t.beneficiaryName}</p>
                                            <p className="text-[9px] text-slate-400 font-mono mt-0.5">{t.applicationNumber} • {t.unit}</p>
                                        </td>
                                        <td className="px-8 py-4">
                                            <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded text-[9px] font-black uppercase tracking-tight group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                                                {t.type}
                                            </span>
                                        </td>
                                        <td className="px-8 py-4 text-xs font-mono text-slate-600">
                                            {t.transactionId}
                                        </td>
                                        <td className="px-8 py-4 text-right text-sm font-black text-emerald-600">
                                            {formatINR(t.amount)}
                                        </td>
                                    </tr>
                                ))}
                                {filteredLedger.length === 0 && (
                                    <tr><td colSpan={5} className="px-8 py-20 text-center text-slate-400 italic text-xs">No transactions found matching your search.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                // --- INGESTION MODE ---
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {!showPreview ? (
                        <div className="lg:col-span-3 bg-white p-16 rounded-[48px] border border-slate-100 shadow-2xl flex flex-col items-center text-center">
                            <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 mb-8 shadow-inner">
                                <FileSpreadsheet size={32} />
                            </div>
                            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Process {batchType} Batch</h3>
                            <label htmlFor="rawInput" className="text-xs text-slate-400 max-w-sm mt-2 mb-10 font-bold leading-relaxed uppercase block">
                                Copy bank ledger rows including Virtual IDs.<br/>
                                <span className="text-indigo-600 font-mono text-[10px] lowercase tracking-tight">AccID, TransID, Date, VID, Amount, UTR, Note</span>
                            </label>
                            
                            <textarea 
                                id="rawInput"
                                name="rawInput"
                                value={rawInput}
                                onChange={(e) => setRawInput(e.target.value)}
                                className="w-full h-80 bg-slate-50 border border-slate-200 rounded-[32px] p-10 font-mono text-xs text-slate-600 focus:ring-8 focus:ring-indigo-500/5 focus:bg-white outline-none transition-all resize-none shadow-inner mb-8"
                                placeholder="Paste Bank Rows Here..."
                            />
                            
                            <button 
                                onClick={handleParse}
                                disabled={!rawInput.trim()}
                                className="w-full max-w-md py-5 bg-indigo-600 text-white rounded-[24px] text-xs font-black uppercase tracking-[0.2em] shadow-2xl shadow-indigo-100 hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center justify-center"
                            >
                                Validate {batchType} Entry <ArrowRight size={16} className="ml-3" />
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="lg:col-span-1 space-y-6">
                                <div className="bg-slate-900 text-white p-10 rounded-[40px] shadow-2xl relative overflow-hidden">
                                    <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-6">Batch Verification</h4>
                                    <div className="space-y-6 relative z-10">
                                        <div>
                                            <p className="text-4xl font-black tracking-tighter">{formatINR(reconciliationSummary.totalReceived)}</p>
                                            <p className="text-[10px] text-slate-400 font-black uppercase mt-1 tracking-widest">Target Credit: {batchType}</p>
                                        </div>
                                        <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex justify-between items-center">
                                            <div className="text-[9px] font-black uppercase tracking-widest text-indigo-200">Valid Links</div>
                                            <div className="text-xl font-black">{reconciliationSummary.mappedCount.toLocaleString('en-IN')}</div>
                                        </div>
                                        {reconciliationSummary.duplicateCount > 0 && (
                                            <div className="p-4 bg-rose-500/20 rounded-2xl border border-rose-500/30 flex justify-between items-center">
                                                <div className="text-[9px] font-black uppercase tracking-widest text-rose-200 flex items-center">
                                                    <AlertCircle size={12} className="mr-2" /> Duplicates
                                                </div>
                                                <div className="text-xl font-black text-rose-100">{reconciliationSummary.duplicateCount}</div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <button 
                                    onClick={handleCommit}
                                    disabled={isReconciling || reconciliationSummary.mappedCount === 0}
                                    className="w-full h-16 bg-indigo-600 text-white rounded-[24px] text-xs font-black uppercase tracking-widest shadow-2xl hover:bg-indigo-700 transition-all flex items-center justify-center disabled:opacity-50"
                                >
                                    {isReconciling ? <RefreshCw size={20} className="animate-spin" /> : 'Finalize Ledger Entry'}
                                </button>
                                <button 
                                    onClick={() => setShowPreview(false)}
                                    className="w-full py-4 border border-slate-200 text-slate-400 rounded-[24px] text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all"
                                >
                                    Back to Ingestion
                                </button>
                            </div>
                            <div className="lg:col-span-2 bg-white rounded-[40px] border border-slate-100 shadow-2xl overflow-hidden flex flex-col">
                                <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center">
                                        <Table className="w-5 h-5 mr-3 text-indigo-600" /> Entry Preview
                                    </h3>
                                </div>
                                <div className="flex-1 overflow-y-auto max-h-[600px]">
                                    <table className="w-full text-left">
                                        <thead className="sticky top-0 bg-slate-50 border-b border-slate-100 z-10">
                                            <tr>
                                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase">Input VID</th>
                                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase">Beneficiary</th>
                                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase">Credit</th>
                                                <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {parsedData.map((t, i) => {
                                                const beneficiary = beneficiaries.find(b => b.virtualAccountId === t.vid);
                                                const isError = !beneficiary || t.isDuplicate;
                                                return (
                                                    <tr key={i} className={`hover:bg-indigo-50/20 transition-all ${isError ? 'bg-rose-50/20' : ''}`}>
                                                        <td className="px-8 py-5">
                                                            <p className="font-black text-slate-800 font-mono text-xs">{t.vid}</p>
                                                            <p className="text-[9px] text-slate-400">{t.transactionId}</p>
                                                        </td>
                                                        <td className="px-8 py-5">
                                                            {beneficiary ? (
                                                                <div className="flex flex-col">
                                                                    <span className="text-[10px] font-bold text-slate-700 uppercase truncate">{beneficiary.name}</span>
                                                                    <span className="text-[9px] text-slate-400">{beneficiary.building}-{beneficiary.flatNumber}</span>
                                                                </div>
                                                            ) : (
                                                                <span className="text-[9px] font-black text-rose-600 bg-rose-100 px-2 py-1 rounded">UNMAPPED</span>
                                                            )}
                                                        </td>
                                                        <td className="px-8 py-5">
                                                            <p className="text-sm font-black text-indigo-600">{formatINR(t.amount)}</p>
                                                            <p className="text-[9px] text-slate-400 font-mono">{t.utr}</p>
                                                        </td>
                                                        <td className="px-8 py-5 text-right">
                                                            {t.isDuplicate ? (
                                                                <span className="px-2 py-1 bg-rose-100 text-rose-700 rounded-lg text-[9px] font-black uppercase tracking-tight">DUPLICATE</span>
                                                            ) : !beneficiary ? (
                                                                <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-lg text-[9px] font-black uppercase tracking-tight">UNKNOWN VID</span>
                                                            ) : (
                                                                <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-[9px] font-black uppercase tracking-tight">VALID</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};