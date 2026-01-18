
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Project, Building, Unit, Beneficiary, BeneficiaryStatus, User, UserRole, PrintTemplate, DocType, UnitStatus, SystemConfig, AuditLogEntry, BrandingConfig } from '../types';
import { 
  Users, Database, Plus, Save, Edit3, Layers, UserCheck, Printer, Download, Trash2, Smartphone, ShieldCheck, ShieldOff, Building2, MapPin, Search, ChevronRight, Settings, BarChart3, TrendingUp, TrendingDown, IndianRupee, PieChart, Activity, Calculator, Home, ArrowLeft, RefreshCw, X, ListTodo, Key, ClipboardList, Clock, Shield, FileText, Filter, Coins, FileSpreadsheet, UploadCloud, Image as ImageIcon, ToggleLeft, ToggleRight, Trash, Palette, Type, Maximize, Layout, Contact, UserCircle, History, Table, FilePieChart, ClipboardPaste, CheckCircle, AlertCircle, Stethoscope, Link2, GitMerge, Lock, Unlock, Siren, FileOutput, Archive, FileDown
} from 'lucide-react';
import { TemplateEditor } from './TemplateEditor';
import { ZoomableAreaChart } from './ZoomableAreaChart';
import { formatINR, formatDate } from '../utils';

interface AdminModuleProps {
    projects: Project[];
    buildings: Building[];
    units: Unit[];
    beneficiaries: Beneficiary[];
    auditLogs: AuditLogEntry[];
    printTemplates: PrintTemplate[];
    systemConfig: SystemConfig;
    users: User[];
    onUpdateTemplate: (t: PrintTemplate) => void;
    onResetTemplate: (id: DocType) => void;
    onUpdateProject: (p: Project) => void;
    onAddProject: (p: Project) => void;
    onDeleteProject: (id: string) => void;
    onUpdateBuilding: (b: Building) => void;
    onAddBuilding: (b: Building, units: Unit[]) => void;
    onDeleteBuilding: (id: string) => void;
    onUpdateUnit: (u: Unit) => void;
    onUpdateBeneficiary: (b: Beneficiary) => void;
    onDeleteBeneficiary: (id: string) => void;
    onUpdateBeneficiariesBulk: (updatedList: Beneficiary[]) => void;
    onUpdateUser: (u: User) => void;
    onAddUser: (u: User) => void;
    onDeleteUser: (id: string) => void;
    onUpdateConfig: (c: SystemConfig) => void;
}

type AdminTab = 'infrastructure' | 'master_data' | 'branding' | 'beneficiary_audit' | 'global_audit' | 'users' | 'templates' | 'reports' | 'security';

// Helper Component for Managing Lists (Dropdowns)
const ListManager = ({ title, items, onChange }: { title: string, items: string[], onChange: (items: string[]) => void }) => {
    const [newItem, setNewItem] = useState('');

    const handleAdd = (e?: React.FormEvent) => {
        e?.preventDefault();
        const val = newItem.trim();
        if (val && !items.includes(val)) {
            onChange([...items, val]);
            setNewItem('');
        }
    };

    const handleRemove = (val: string) => {
        onChange(items.filter(i => i !== val));
    };

    return (
        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl flex flex-col h-full">
            <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight mb-6 flex items-center">
                <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl mr-3"><ListTodo size={18} /></span> {title}
            </h4>
            
            <div className="flex-1 content-start flex flex-wrap gap-2 mb-6 max-h-40 overflow-y-auto custom-scrollbar">
                {items.length === 0 && <span className="text-xs text-slate-400 italic">No items defined.</span>}
                {items.map((item) => (
                    <span key={item} className="inline-flex items-center px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-600 group hover:border-rose-200 hover:bg-rose-50 transition-colors">
                        {item}
                        <button onClick={() => handleRemove(item)} className="ml-2 text-slate-300 group-hover:text-rose-500 transition-colors"><X size={12} /></button>
                    </span>
                ))}
            </div>

            <form onSubmit={handleAdd} className="flex gap-2 pt-4 border-t border-slate-50">
                <input 
                    type="text" 
                    value={newItem}
                    onChange={(e) => setNewItem(e.target.value)}
                    placeholder="Add item..."
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all"
                />
                <button type="submit" disabled={!newItem.trim()} className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                    <Plus size={16} />
                </button>
            </form>
        </div>
    );
};

export const AdminModule: React.FC<AdminModuleProps> = ({ 
    projects, buildings, units, beneficiaries, auditLogs, printTemplates, systemConfig, users,
    onUpdateTemplate, onResetTemplate, onAddProject, onUpdateProject, onDeleteProject,
    onAddBuilding, onUpdateBuilding, onDeleteBuilding, onUpdateUnit, onUpdateConfig,
    onAddUser, onUpdateUser, onDeleteUser, onUpdateBeneficiariesBulk, onUpdateBeneficiary, onDeleteBeneficiary
}) => {
    const [activeTab, setActiveTab] = useState<AdminTab>('infrastructure');
    const [infrastructureView, setInfrastructureView] = useState<{ type: 'list' | 'project' | 'building', id?: string }>({ type: 'list' });
    const [showAddProjectModal, setShowAddProjectModal] = useState(false);
    const [showAddBuildingModal, setShowAddBuildingModal] = useState(false);
    const [showAddUserModal, setShowAddUserModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
    const [editingBuildingId, setEditingBuildingId] = useState<string | null>(null);
    const [editingUserId, setEditingUserId] = useState<string | null>(null);
    const [masterSearch, setMasterSearch] = useState('');
    const [importRaw, setImportRaw] = useState('');
    const [isImporting, setIsImporting] = useState(false);
    const [healthReport, setHealthReport] = useState<{status: string, details: string[]} | null>(null);
    
    // New state for Master Data editing
    const [editingMasterBenId, setEditingMasterBenId] = useState<string | null>(null);
    const [showEditMasterBenModal, setShowEditMasterBenModal] = useState(false);

    const activeProject = projects.find(p => p.id === infrastructureView.id);
    const projectBuildings = buildings.filter(b => b.projectId === infrastructureView.id);

    const blockedUsers = useMemo(() => users.filter(u => u.isBlocked), [users]);

    const handleUnblockUser = (user: User) => {
        if(window.confirm(`Release security block for ${user.username}? This will reset login failures.`)) {
            onUpdateUser({
                ...user,
                isBlocked: false,
                isActive: true, // Re-activate user
                failedLoginAttempts: 0,
                blockedIp: undefined
            });
        }
    };

    const handleDeleteMasterBen = (ben: Beneficiary) => {
        if(window.confirm(`WARNING: Are you sure you want to permanently delete ${ben.name}? \n\nThis will release Unit ${ben.building}-${ben.flatNumber} back to VACANT status.`)) {
            onDeleteBeneficiary(ben.id);
        }
    };

    const filteredMasterData = useMemo(() => {
        return beneficiaries.filter(b => 
            b.name.toLowerCase().includes(masterSearch.toLowerCase()) || 
            b.applicationNumber.toLowerCase().includes(masterSearch.toLowerCase()) ||
            b.project.toLowerCase().includes(masterSearch.toLowerCase())
        );
    }, [beneficiaries, masterSearch]);

    const financialTrendData = useMemo(() => {
        const dailyPayments: Record<string, number> = {};
        let minDateStr = new Date().toISOString().split('T')[0];
        
        beneficiaries.forEach(b => {
            b.paymentHistory?.forEach(p => {
                const day = p.date;
                if(day) {
                    dailyPayments[day] = (dailyPayments[day] || 0) + p.amount;
                    if (day < minDateStr) minDateStr = day;
                }
            });
        });

        const trend = [];
        let runningTotal = 0;
        const start = new Date(minDateStr);
        const end = new Date();
        
        if (Object.keys(dailyPayments).length === 0) {
            trend.push({ date: minDateStr, amount: 0 });
        } else {
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                const dStr = d.toISOString().split('T')[0];
                runningTotal += (dailyPayments[dStr] || 0);
                trend.push({ date: dStr, amount: runningTotal });
            }
        }
        
        return [{
            name: 'Total Revenue',
            color: '#4f46e5',
            data: trend
        }];
    }, [beneficiaries]);

    const runIntegrityCheck = () => {
        const log: string[] = [];
        let issues = 0;

        // 1. Application Number Uniqueness
        const appNos = beneficiaries.map(b => b.applicationNumber);
        const duplicates = appNos.filter((item, index) => appNos.indexOf(item) !== index);
        if(duplicates.length > 0) { 
            log.push(`CRITICAL: ${duplicates.length} Duplicate Application Numbers detected (${duplicates.join(', ')}).`); 
            issues++; 
        } else { 
            log.push(`SUCCESS: All ${appNos.length} Application Numbers are Unique.`); 
        }

        // 2. VID Consistency
        let vidErrors = 0; 
        let totalTxns = 0;
        beneficiaries.forEach(b => { 
            totalTxns += b.paymentHistory.length; 
            const mismatch = b.paymentHistory.filter(p => p.virtualAccountId !== b.virtualAccountId); 
            if(mismatch.length > 0) vidErrors++; 
        });
        if(vidErrors > 0) { 
            log.push(`WARNING: ${vidErrors} beneficiaries have payments with mismatched VIDs.`); 
            issues++; 
        } else { 
            log.push(`SUCCESS: 100% VID Match across ${totalTxns} transactions.`); 
        }

        // 3. Unit-Beneficiary Linkage (Bi-directional Check)
        let linkErrors = 0;
        let ghostUnits = 0;
        
        // Forward Check: Ben -> Unit
        beneficiaries.forEach(b => { 
            if([BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status)) return; 
            
            const u = units.find(unit => unit.id === b.unitId); 
            if(!u) { 
                log.push(`ERROR: App ${b.applicationNumber} linked to non-existent Unit ID (${b.unitId}).`); 
                linkErrors++; 
            } else if(u.flatNumber !== b.flatNumber) { 
                log.push(`MISMATCH: App ${b.applicationNumber} Flat (${b.flatNumber}) != Unit Flat (${u.flatNumber}).`); 
                linkErrors++; 
            }
        });

        // Reverse Check: Unit -> Ben
        units.forEach(u => {
            if (u.status !== UnitStatus.Vacant && u.status !== UnitStatus.Reserved) {
                if (!u.beneficiaryId) {
                    log.push(`GHOST: Unit ${u.buildingName}-${u.flatNumber} is ${u.status} but has no Beneficiary ID.`);
                    ghostUnits++;
                } else {
                    const linkedBen = beneficiaries.find(b => b.id === u.beneficiaryId);
                    if (!linkedBen) {
                        log.push(`ORPHAN: Unit ${u.buildingName}-${u.flatNumber} links to missing Beneficiary ID (${u.beneficiaryId}).`);
                        ghostUnits++;
                    }
                }
            }
        });

        if(linkErrors === 0 && ghostUnits === 0) {
            log.push(`SUCCESS: Perfect Bi-directional Mapping between Units and Beneficiaries.`); 
        } else {
            issues += (linkErrors + ghostUnits);
        }

        // 4. Financial Summation Check
        let financeErrors = 0;
        beneficiaries.forEach(b => {
            const historySum = b.paymentHistory.reduce((sum, p) => sum + p.amount, 0);
            if (Math.abs(historySum - b.paidAmount) > 1.0) {
                log.push(`FINANCE: ${b.applicationNumber} ledger sum (${formatINR(historySum)}) != paidAmount field (${formatINR(b.paidAmount)}).`);
                financeErrors++;
            }
        });
        
        if (financeErrors > 0) {
            log.push(`WARNING: ${financeErrors} records have payment summation discrepancies.`);
            issues++;
        } else {
            log.push(`SUCCESS: Financial Aggregates verified against Transaction Ledgers.`);
        }

        setHealthReport({ status: issues === 0 ? 'Healthy' : 'Attention Needed', details: log });
    };

    const generateTodayReport = () => {
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        const timestamp = today.toLocaleString('en-IN');

        let report = `DAILY STATUS REPORT - URBAN HOUSING HUB\n`;
        report += `Generated: ${timestamp}\n`;
        report += `=================================================\n\n`;

        // 1. Executive Summary
        const activeBens = beneficiaries.filter(b => ![BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status));
        const totalCollected = activeBens.reduce((acc, b) => acc + b.paidAmount, 0);
        const totalDue = activeBens.reduce((acc, b) => acc + (b.totalCost - b.sharePaid), 0);
        
        report += `1. EXECUTIVE SUMMARY\n`;
        report += `--------------------\n`;
        report += `Total Active Applications: ${activeBens.length}\n`;
        report += `Total Cumulative Collection: ${formatINR(totalCollected)}\n`;
        report += `Total Pending Dues: ${formatINR(totalDue)}\n\n`;

        // 2. Project Wise Status
        report += `2. PROJECT-WISE BREAKDOWN\n`;
        report += `-------------------------\n`;
        
        projects.forEach(p => {
            const pBens = activeBens.filter(b => b.project === p.name);
            const pCollected = pBens.reduce((acc, b) => acc + b.paidAmount, 0);
            const pOccupied = pBens.filter(b => b.status === BeneficiaryStatus.PossessionGiven).length;
            
            report += `PROJECT: ${p.name.toUpperCase()}\n`;
            report += ` - Active Applicants: ${pBens.length} / ${p.totalUnits}\n`;
            report += ` - Possession Given: ${pOccupied}\n`;
            report += ` - Finance Collected: ${formatINR(pCollected)}\n\n`;
        });

        // 3. Today's Activity
        report += `3. TODAY'S ACTIVITY (${today.toLocaleDateString('en-IN')})\n`;
        report += `--------------------------------------\n`;
        
        let txnCount = 0;
        let txnTotal = 0;
        beneficiaries.forEach(b => {
            const todayTxns = b.paymentHistory.filter(pay => pay.date === todayStr);
            todayTxns.forEach(t => {
                report += `[PAYMENT] ${b.name} (${b.applicationNumber}): ${formatINR(t.amount)} via ${t.type}\n`;
                txnCount++;
                txnTotal += t.amount;
            });
        });

        if (txnCount === 0) report += `No payments recorded today.\n`;
        else report += `> Total Today: ${formatINR(txnTotal)} from ${txnCount} transactions.\n`;

        report += `\n`;

        const docsToday = beneficiaries.filter(b => 
            (b.challanPrintDate?.startsWith(todayStr)) ||
            (b.allotmentPrintDate?.startsWith(todayStr)) ||
            (b.possessionPrintDate?.startsWith(todayStr))
        );

        if (docsToday.length > 0) {
            docsToday.forEach(b => {
                let action = '';
                if (b.challanPrintDate?.startsWith(todayStr)) action = 'Challan Issued';
                else if (b.allotmentPrintDate?.startsWith(todayStr)) action = 'Allotment Letter';
                else if (b.possessionPrintDate?.startsWith(todayStr)) action = 'Possession Letter';
                report += `[DOC] ${b.name} (${b.applicationNumber}): ${action}\n`;
            });
        } else {
            report += `No major documentation events recorded today.\n`;
        }

        const element = document.createElement("a");
        const file = new Blob([report], {type: 'text/plain'});
        element.href = URL.createObjectURL(file);
        element.download = `Daily_Report_${todayStr}.txt`;
        document.body.appendChild(element); 
        element.click();
    };

    const handleBulkImport = () => {
        if (!importRaw.trim()) return;
        setIsImporting(true);
        const rows = importRaw.trim().split('\n');
        const newBeneficiaries: Beneficiary[] = [...beneficiaries];
        let successCount = 0; 
        let failCount = 0;
        const errorLog: string[] = [];

        rows.forEach((row, index) => {
            const cols = row.split(/\t|,|;/).map(c => c.trim());
            // Format: App No | Name | Contact | Address | wing/Building | Allocated No | Project Name | VID | Status
            if (cols.length < 9) {
                failCount++;
                errorLog.push(`Row ${index + 1}: Invalid format. Expected at least 9 columns.`);
                return;
            }
            
            const [appNo, name, contact, address, wing, allocatedNo, projName, vid, status] = cols;
            const flatNo = `${wing}-${allocatedNo}`;
            
            const project = projects.find(p => p.name.toUpperCase() === projName.toUpperCase());
            if (!project) { 
                failCount++; 
                errorLog.push(`Row ${index + 1}: Project '${projName}' not found in Inventory.`);
                return; 
            }
            
            const unit = units.find(u => u.projectId === project.id && (
                u.flatNumber.toUpperCase() === flatNo.toUpperCase() ||
                (u.flatNumber.toUpperCase() === allocatedNo.toUpperCase() && u.buildingName.toUpperCase() === wing.toUpperCase())
            ));

            if (!unit) { 
                failCount++; 
                errorLog.push(`Row ${index + 1}: Flat '${flatNo}' not found in Project '${projName}'. Add it to Inventory first.`);
                return; 
            }
            
            if (newBeneficiaries.find(b => b.applicationNumber === appNo)) {
                failCount++;
                errorLog.push(`Row ${index + 1}: Application No '${appNo}' already exists.`);
                return;
            }

            const waterDep = 5000; 
            const elecDep = 2500; 
            const societyDep = 10000;
            const derivedBaseCost = unit.cost - waterDep - elecDep;

            const benId = `B-IMPORT-${Date.now()}-${successCount}`;
            const newBen: Beneficiary = { 
                id: benId, 
                applicationNumber: appNo, 
                name: name, 
                contactNumber: contact || 'N/A', 
                address: address || '',
                virtualAccountId: vid, 
                unitId: unit.id, 
                status: (status as BeneficiaryStatus) || BeneficiaryStatus.LotteryWinner, 
                paidAmount: 0, sharePaid: 0, waterPaid: 0, elecPaid: 0, 
                totalCost: derivedBaseCost, 
                waterDepositAmt: waterDep, 
                electricDepositAmt: elecDep, 
                societyDepositAmt: societyDep, 
                project: project.name, 
                building: unit.buildingName, 
                flatNumber: unit.flatNumber, 
                floor: unit.floor, 
                carpetArea: unit.carpetArea, 
                registrationReady: false, 
                paymentHistory: [], 
                waterDepositPaid: false, 
                electricMeterDepositPaid: false, 
                societyDepositPaid: false, 
                agreementExecuted: false, 
                bankNocUploaded: false, 
                bankSanctionLetterUploaded: false 
            };
            newBeneficiaries.push(newBen); 
            successCount++; 
            onUpdateUnit({ ...unit, status: UnitStatus.Allotted, beneficiaryId: benId });
        });

        onUpdateBeneficiariesBulk(newBeneficiaries); 
        setIsImporting(false); 
        setShowImportModal(false); 
        setImportRaw(''); 
        
        let message = `Ingestion Result:\nSuccess: ${successCount}\nFailed: ${failCount}`;
        if (errorLog.length > 0) {
            message += `\n\nErrors:\n` + errorLog.slice(0, 10).join('\n') + (errorLog.length > 10 ? '\n...and more.' : '');
        }
        alert(message);
    };

    const handleBrandingChange = (field: keyof BrandingConfig, value: string) => { onUpdateConfig({ ...systemConfig, branding: { ...systemConfig.branding, [field]: value } }); };
    
    // Handler for System Lists (Dropdowns)
    const handleListUpdate = (field: keyof SystemConfig, newItems: string[]) => {
        onUpdateConfig({ ...systemConfig, [field]: newItems });
    };

    const downloadAuditCSV = () => { /* ... existing ... */ };
    const downloadGlobalAuditCSV = () => { /* ... existing ... */ };

    const inactiveBeneficiaries = useMemo(() => 
        beneficiaries.filter(b => [BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status)),
    [beneficiaries]);

    const downloadRefundLedgerCSV = () => {
        const headers = [
            "Termination Date", 
            "App No", 
            "Name", 
            "Project", 
            "Unit", 
            "Total Paid (Gross)", 
            "Penalty Deducted", 
            "Net Refundable", 
            "Bank Share", 
            "Beneficiary Share", 
            "Dept Approval",
            "Refund Status", 
            "Processed Date",
            "Batch Ref",
            "Bank Remarks",
            "Termination Reason",
            "Cancellation Notes"
        ];

        const rows = inactiveBeneficiaries.map(b => {
            const gross = (b.sharePaid || 0) + (b.waterPaid || 0) + (b.elecPaid || 0);
            const net = (b.beneficiaryRefundAmount || 0) + (b.bankRefundAmount || 0);
            return [
                b.terminationDate ? new Date(b.terminationDate).toLocaleDateString('en-IN') : '-',
                b.applicationNumber,
                `"${b.name}"`, 
                b.project,
                `${b.building}-${b.flatNumber}`,
                gross,
                b.penaltyAmount || 0,
                net,
                b.bankRefundAmount || 0,
                b.beneficiaryRefundAmount || 0,
                b.refundApprovedByDept ? 'Approved' : 'Pending',
                b.refundProcessed ? 'PROCESSED' : 'PENDING',
                b.refundProcessedDate ? new Date(b.refundProcessedDate).toLocaleDateString('en-IN') : '-',
                b.refundBatchNumber || '-',
                `"${b.refundBankRemarks || '-'}"`,
                `"${b.terminationReason || 'N/A'}"`,
                `"${b.cancellationNotes || '-'}"`
            ].join(',');
        });

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Refund_Cancellation_Ledger_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    return (
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col h-[calc(100vh-140px)]">
            <div className="bg-slate-900 px-10 pt-8 text-white shrink-0 overflow-x-auto no-scrollbar">
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center">
                        <div className="p-3 bg-indigo-600 rounded-2xl mr-5 transition-colors">
                            <Settings className="w-6 h-6 text-white" />
                        </div>
                        <h2 className="text-2xl font-black uppercase tracking-tight">System Configuration</h2>
                    </div>
                </div>
                <div className="flex space-x-1 min-w-max">
                    <TabButton active={activeTab === 'infrastructure'} onClick={() => { setActiveTab('infrastructure'); setInfrastructureView({ type: 'list' }); }} icon={<Layers size={16}/>} label="Inventory" />
                    <TabButton active={activeTab === 'master_data'} onClick={() => setActiveTab('master_data')} icon={<Database size={16}/>} label="Master Data" />
                    <TabButton active={activeTab === 'branding'} onClick={() => setActiveTab('branding')} icon={<Palette size={16}/>} label="Branding" />
                    <TabButton active={activeTab === 'users'} onClick={() => setActiveTab('users')} icon={<Users size={16}/>} label="Staff Users" />
                    <TabButton active={activeTab === 'security'} onClick={() => setActiveTab('security')} icon={<ShieldCheck size={16}/>} label="Security" />
                    <TabButton active={activeTab === 'beneficiary_audit'} onClick={() => setActiveTab('beneficiary_audit')} icon={<ClipboardList size={16}/>} label="Ben. Audit" />
                    <TabButton active={activeTab === 'global_audit'} onClick={() => setActiveTab('global_audit')} icon={<Stethoscope size={16}/>} label="Integrity" />
                    <TabButton active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} icon={<FilePieChart size={16}/>} label="Reports" />
                    <TabButton active={activeTab === 'templates'} onClick={() => setActiveTab('templates')} icon={<Printer size={16}/>} label="Templates" />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-50/50 p-10">
                {activeTab === 'branding' && (
                    <div className="max-w-5xl space-y-8 animate-in fade-in slide-in-from-bottom-4">
                        {/* Visual Identity Section */}
                        <BrandingSection title="Visual Identity" icon={<Palette size={18}/>}>
                            <div className="space-y-6">
                                {/* Color Picker */}
                                <div><label htmlFor="primaryColor" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Primary Theme Color</label><div className="flex items-center gap-4"><input type="color" id="primaryColor" name="primaryColor" value={systemConfig.branding.primaryColor} onChange={(e) => handleBrandingChange('primaryColor', e.target.value)} className="w-16 h-16 rounded-xl border-none cursor-pointer bg-transparent" /><input type="text" value={systemConfig.branding.primaryColor} onChange={(e) => handleBrandingChange('primaryColor', e.target.value)} className="flex-1 bg-white border border-slate-200 rounded-xl p-3 text-sm font-mono font-bold uppercase" /></div></div>
                                {/* Logo URL */}
                                <div><label htmlFor="clientLogo" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Client Identity (Logo URL)</label><div className="flex gap-4 items-start"><div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden border border-slate-200 shrink-0">{systemConfig.branding.clientLogo ? <img src={systemConfig.branding.clientLogo} className="w-full h-full object-contain" /> : <ImageIcon className="text-slate-300"/>}</div><input type="text" id="clientLogo" name="clientLogo" value={systemConfig.branding.clientLogo || ''} placeholder="https://..." onChange={(e) => handleBrandingChange('clientLogo', e.target.value)} className="flex-1 bg-white border border-slate-200 rounded-xl p-3 text-sm" /></div></div>
                            </div>
                        </BrandingSection>

                        {/* Application Identity Section */}
                        <BrandingSection title="Application Metadata" icon={<Type size={18}/>}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div><label htmlFor="appTitle" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">App Title (Header)</label><input type="text" id="appTitle" name="appTitle" value={systemConfig.branding.appTitle || ''} onChange={(e) => handleBrandingChange('appTitle', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold" /></div>
                                <div><label htmlFor="appSubtitle" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">App Subtitle</label><input type="text" id="appSubtitle" name="appSubtitle" value={systemConfig.branding.appSubtitle || ''} onChange={(e) => handleBrandingChange('appSubtitle', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold" /></div>
                            </div>
                        </BrandingSection>

                        {/* Login Screen Configuration */}
                        <BrandingSection title="Login Portal Text" icon={<Layout size={18}/>}>
                            <div className="space-y-6">
                                <div><label htmlFor="loginHeader" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Login Page Headline</label><input type="text" id="loginHeader" name="loginHeader" value={systemConfig.branding.loginHeader} onChange={(e) => handleBrandingChange('loginHeader', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold" /></div>
                                <div><label htmlFor="loginSubheader" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Login Subheader / Welcome Message</label><textarea id="loginSubheader" name="loginSubheader" value={systemConfig.branding.loginSubheader} onChange={(e) => handleBrandingChange('loginSubheader', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold resize-none h-20" /></div>
                                <div><label htmlFor="loginFooter" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Footer Credits</label><input type="text" id="loginFooter" name="loginFooter" value={systemConfig.branding.loginFooter} onChange={(e) => handleBrandingChange('loginFooter', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold" /></div>
                            </div>
                        </BrandingSection>

                        {/* Typography */}
                        <BrandingSection title="Typography" icon={<Type size={18}/>}>
                             <div><label htmlFor="fontFamily" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">System Font Family</label>
                             <select id="fontFamily" name="fontFamily" value={systemConfig.branding.fontFamily} onChange={(e) => handleBrandingChange('fontFamily', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none">
                                <option value="Inter">Inter (Google Sans Style)</option>
                                <option value="Roboto">Roboto (Android Standard)</option>
                                <option value="Open Sans">Open Sans (High Legibility)</option>
                                <option value="Lato">Lato (Geometric)</option>
                                <option value="Libre Baskerville">Libre Baskerville (Serif)</option>
                                <option value="Hind Madurai">Hind Madurai (Indic)</option>
                             </select>
                             </div>
                        </BrandingSection>

                        {/* System Dropdown Configuration */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <ListManager 
                                title="Scheme Types" 
                                items={systemConfig.schemeTypes} 
                                onChange={(items) => handleListUpdate('schemeTypes', items)} 
                            />
                            <ListManager 
                                title="Payment Modes" 
                                items={systemConfig.paymentModes} 
                                onChange={(items) => handleListUpdate('paymentModes', items)} 
                            />
                            <ListManager 
                                title="Handover Protocols" 
                                items={systemConfig.handoverProtocols} 
                                onChange={(items) => handleListUpdate('handoverProtocols', items)} 
                            />
                            <ListManager 
                                title="Termination Reasons" 
                                items={systemConfig.terminationReasons} 
                                onChange={(items) => handleListUpdate('terminationReasons', items)} 
                            />
                        </div>
                    </div>
                )}
                
                {/* Infrastructure Tab */}
                {activeTab === 'infrastructure' && ( <div className="space-y-8 animate-in fade-in duration-300"> {infrastructureView.type === 'list' && ( <> <div className="flex justify-between items-center mb-6"> <h3 className="text-xl font-black text-slate-800 uppercase">Registered Projects</h3> <button onClick={() => { setEditingProjectId(null); setShowAddProjectModal(true); }} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg"><Plus size={16} className="mr-2" /> Add Project</button> </div> <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"> {projects.map(p => ( <div key={p.id} className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl group hover:border-indigo-200 transition-all flex flex-col"> <div className="flex justify-between items-start mb-6"><div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl h-16 w-16 flex items-center justify-center overflow-hidden border">{p.logoUrl ? <img src={p.logoUrl} className="max-h-full max-w-full object-contain" /> : <Building2 size={24} />}</div><div className="flex gap-2"><button onClick={() => { setEditingProjectId(p.id); setShowAddProjectModal(true); }} className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"><Edit3 size={16}/></button><button onClick={() => onDeleteProject(p.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 size={16}/></button></div></div> <h3 className="text-xl font-black text-slate-800 mb-2 truncate">{p.name}</h3> <div className="flex flex-wrap gap-2 mb-6"><span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[9px] font-black uppercase tracking-widest">{p.totalUnits} Flats</span><span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[9px] font-black uppercase tracking-widest">{p.numBuildings} Buildings</span></div> <button onClick={() => setInfrastructureView({ type: 'project', id: p.id })} className="w-full py-3 bg-slate-50 text-slate-600 rounded-xl text-[10px] font-black uppercase flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all">Manage Buildings <ChevronRight size={14} className="ml-2" /></button> </div> ))} </div> </> )} {infrastructureView.type === 'project' && activeProject && ( <div className="space-y-6"> <button onClick={() => setInfrastructureView({ type: 'list' })} className="flex items-center text-slate-400 font-black uppercase text-[10px] hover:text-indigo-600 transition-colors"><ArrowLeft size={16} className="mr-2" /> Back to Project Registry</button> <div className="flex justify-between items-center"> <div><h2 className="text-2xl font-black">{activeProject.name} Buildings</h2><p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Defined Capacity: {activeProject.totalUnits} Flats across {activeProject.numBuildings} nodes</p></div> <button onClick={() => { setEditingBuildingId(null); setShowAddBuildingModal(true); }} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg"><Plus size={16} className="mr-2" /> Add Building</button> </div> <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"> {projectBuildings.map(b => ( <div key={b.id} className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl group hover:border-indigo-200 transition-all flex flex-col"> <div className="flex justify-between mb-6"><div className="p-3 bg-slate-50 text-slate-600 rounded-xl"><Layers size={20} /></div><div className="flex gap-2"><button onClick={() => { setEditingBuildingId(b.id); setShowAddBuildingModal(true); }} className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"><Edit3 size={16}/></button><button onClick={() => onDeleteBuilding(b.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 size={16}/></button></div></div> <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Wing {b.name}</h3> <p className="text-xs text-slate-400 font-bold mt-1 uppercase">{b.floors} Floors • {b.unitsPerFloor} Flats/Floor</p> <div className="mt-4 p-4 bg-slate-50 rounded-2xl space-y-2"><div className="flex justify-between text-[9px] font-black uppercase text-slate-400"><span>Water Deposit</span><span className="text-slate-800">{formatINR(b.waterDepositRate || 0)}</span></div><div className="flex justify-between text-[9px] font-black uppercase text-slate-400"><span>Electricity Deposit</span><span className="text-slate-800">{formatINR(b.electricDepositRate || 0)}</span></div><div className="flex justify-between text-[9px] font-black uppercase text-slate-400 border-t pt-2 mt-2"><span>Total Collectable</span><span className="text-indigo-600">{formatINR(b.totalFlatCostToCollect || 0)}</span></div></div> </div> ))} </div> </div> )} </div> )}
                
                {/* Master Data Tab */}
                {activeTab === 'master_data' && ( <div className="space-y-6"> <div className="flex justify-between items-center"> <div className="relative w-80"><Search className="absolute left-4 top-3 h-4 w-4 text-slate-300" /><input type="text" name="masterSearch" aria-label="Search Master Ledger" placeholder="Filter Master Ledger..." className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs outline-none focus:border-indigo-600" value={masterSearch} onChange={(e) => setMasterSearch(e.target.value)} /></div> <button onClick={() => setShowImportModal(true)} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg"><UploadCloud size={16} className="mr-2" /> Bulk Data Ingestion</button> </div> <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm"> <table className="w-full text-left text-[11px] font-bold"> <thead className="bg-slate-50 border-b uppercase text-slate-400 tracking-wider"> <tr> <th className="px-8 py-4">Application</th> <th className="px-8 py-4">Name</th> <th className="px-8 py-4">Contact</th> <th className="px-8 py-4">VID Link</th> <th className="px-8 py-4">Flat</th> <th className="px-8 py-4">Project</th> <th className="px-8 py-4 text-right">Action</th> </tr> </thead> <tbody className="divide-y"> {filteredMasterData.map(b => ( <tr key={b.id} className="hover:bg-slate-50/50 transition-all"> <td className="px-8 py-4 font-mono text-indigo-600">{b.applicationNumber}</td> <td className="px-8 py-4 font-black">{b.name}</td> <td className="px-8 py-4 text-slate-600">{b.contactNumber}</td> <td className="px-8 py-4 font-mono text-slate-500 bg-slate-50 px-2 py-1 rounded inline-block text-[9px]">{b.virtualAccountId}</td> <td className="px-8 py-4 uppercase text-slate-500">{b.building}-{b.flatNumber}</td> <td className="px-8 py-4 uppercase font-bold text-slate-400">{b.project}</td> <td className="px-8 py-4 text-right"> <div className="flex justify-end gap-2"> <button onClick={() => { setEditingMasterBenId(b.id); setShowEditMasterBenModal(true); }} className="p-2 text-slate-400 hover:text-indigo-600 transition-colors bg-slate-50 rounded-xl hover:bg-indigo-50"><Edit3 size={16} /></button> <button onClick={() => handleDeleteMasterBen(b)} className="p-2 text-slate-400 hover:text-rose-600 transition-colors bg-slate-50 rounded-xl hover:bg-rose-50"><Trash2 size={16} /></button> </div> </td> </tr> ))} </tbody> </table> </div> </div> )}
                
                {/* Users Tab */}
                {activeTab === 'users' && ( <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden animate-in fade-in duration-300"> <div className="p-8 border-b border-slate-50 flex justify-between items-center"> <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Staff Credentials</h3> <button onClick={() => { setEditingUserId(null); setShowAddUserModal(true); }} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg hover:bg-indigo-700 transition-all"><Plus size={16} className="mr-2" /> Add Staff Account</button> </div> <table className="w-full text-left"> <thead className="bg-slate-50 font-black text-slate-400 uppercase tracking-widest border-b border-slate-100"> <tr> <th className="px-8 py-5 text-[10px]">Staff Name</th> <th className="px-8 py-5 text-[10px]">Username</th> <th className="px-8 py-5 text-[10px]">Role</th> <th className="px-8 py-5 text-right text-[10px]">Status</th> <th className="px-8 py-5 text-right text-[10px]">Action</th> </tr> </thead> <tbody className="divide-y divide-slate-50"> {users.map(u => ( <tr key={u.id} className={`hover:bg-slate-50 transition-all group ${u.isBlocked ? 'bg-red-50/50' : ''}`}> <td className="px-8 py-5 text-sm font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{u.name}</td> <td className="px-8 py-5 text-xs font-bold text-indigo-600 font-mono">{u.username}</td> <td className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase">{u.role}</td> <td className="px-8 py-5 text-right"> {u.isBlocked ? ( <span className="px-2 py-1 rounded-lg text-[8px] font-black uppercase bg-red-100 text-red-600">Blocked</span> ) : ( <span className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase ${u.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>{u.isActive ? 'Active' : 'Inactive'}</span> )} </td> <td className="px-8 py-5 text-right"> <div className="flex justify-end gap-2"> <button onClick={() => { setEditingUserId(u.id); setShowAddUserModal(true); }} className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"><Edit3 size={16}/></button> <button onClick={() => onDeleteUser(u.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 size={16}/></button> </div> </td> </tr> ))} </tbody> </table> </div> )}
                
                {/* Security Tab */}
                {activeTab === 'security' && ( <div className="space-y-8 animate-in fade-in duration-300"> <div className="bg-slate-900 rounded-[40px] p-10 text-white shadow-2xl relative overflow-hidden"> <div className="relative z-10 flex justify-between items-end"> <div> <h3 className="text-2xl font-black uppercase tracking-tight flex items-center"> <Siren className="mr-4 text-red-500" /> Security Command Center </h3> <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-2"> Active Threat Monitoring & Access Control </p> </div> <div className="text-right"> <p className="text-4xl font-black text-red-500">{blockedUsers.length}</p> <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Active Blocks</p> </div> </div> </div> <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden"> <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-red-50/10"> <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center"> <Lock className="w-4 h-4 mr-2 text-slate-400" /> Blocked Entities Ledger </h3> </div> <table className="w-full text-left"> <thead className="bg-slate-50 font-black text-slate-400 uppercase tracking-widest border-b border-slate-100"> <tr> <th className="px-8 py-5 text-[10px]">User Account</th> <th className="px-8 py-5 text-[10px]">Detected IP</th> <th className="px-8 py-5 text-[10px]">Failures</th> <th className="px-8 py-5 text-[10px]">Last Attempt</th> <th className="px-8 py-5 text-right text-[10px]">Action</th> </tr> </thead> <tbody className="divide-y divide-slate-50"> {blockedUsers.length === 0 ? ( <tr><td colSpan={5} className="px-8 py-8 text-center text-slate-400 text-xs italic">System Secure. No active blocks.</td></tr> ) : blockedUsers.map(u => ( <tr key={u.id} className="hover:bg-red-50/10 transition-all"> <td className="px-8 py-5 font-bold text-slate-800 text-sm">{u.username}</td> <td className="px-8 py-5 font-mono text-xs text-slate-500">{u.blockedIp || 'Unknown'}</td> <td className="px-8 py-5 font-black text-red-600">{u.failedLoginAttempts}/5</td> <td className="px-8 py-5 text-xs font-medium text-slate-500">Just Now</td> <td className="px-8 py-5 text-right"> <button onClick={() => handleUnblockUser(u)} className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-100 flex items-center ml-auto" > <Unlock size={12} className="mr-2" /> Release Block </button> </td> </tr> ))} </tbody> </table> </div> </div> )}
                
                {/* Beneficiary Audit Tab */}
                {activeTab === 'beneficiary_audit' && ( <div className="space-y-6"> <div className="flex justify-between items-center bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm"> <div> <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Beneficiary Milestone Tracker</h3> <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Lifecycle Events & Timestamp Verification</p> </div> <button onClick={downloadAuditCSV} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg hover:bg-indigo-700 transition-all"> <Download size={16} className="mr-2" /> Export Audit CSV </button> </div> <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden"> <div className="overflow-x-auto"> <table className="w-full text-left"> <thead className="bg-slate-50 font-black text-slate-400 uppercase tracking-widest border-b border-slate-100"> <tr> <th className="px-8 py-5 text-[10px]">Application</th> <th className="px-8 py-5 text-[10px]">Beneficiary</th> <th className="px-8 py-5 text-[10px]">Challan</th> <th className="px-8 py-5 text-[10px]">Allotment</th> <th className="px-8 py-5 text-[10px]">Agreement</th> <th className="px-8 py-5 text-[10px]">Bank NOC</th> <th className="px-8 py-5 text-[10px]">Possession</th> <th className="px-8 py-5 text-[10px]">Handover</th> <th className="px-8 py-5 text-[10px]">Notice 1</th> <th className="px-8 py-5 text-[10px]">Notice 2</th> <th className="px-8 py-5 text-[10px]">Notice 3</th> <th className="px-8 py-5 text-[10px]">Account Status</th> </tr> </thead> <tbody className="divide-y divide-slate-50"> {beneficiaries.map(b => ( <tr key={b.id} className="hover:bg-slate-50 transition-all"> <td className="px-8 py-4 font-mono text-xs text-indigo-600 font-bold">{b.applicationNumber}</td> <td className="px-8 py-4 text-xs font-bold text-slate-700">{b.name}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{formatDate(b.challanPrintDate) || '-'}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{formatDate(b.allotmentPrintDate) || '-'}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{formatDate(b.reg_AgreementRegDate) || '-'}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{formatDate(b.nocDate) || '-'}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{formatDate(b.possessionPrintDate) || '-'}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{formatDate(b.handoverDate) || '-'}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{(b.demandNoticePrintCount || 0) >= 1 ? formatDate(b.demandNoticeFirstPrintDate) : '-'}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{(b.demandNoticePrintCount || 0) >= 2 ? 'Sent' : '-'}</td> <td className="px-8 py-4 text-xs font-medium text-slate-500">{(b.demandNoticePrintCount || 0) >= 3 ? 'Sent' : '-'}</td> <td className="px-8 py-4"> {[BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status) ? <span className="inline-flex items-center px-2 py-1 rounded text-[10px] font-black uppercase bg-red-100 text-red-600">Inactive</span> : <span className="inline-flex items-center px-2 py-1 rounded text-[10px] font-black uppercase bg-emerald-100 text-emerald-600">Active</span> } </td> </tr> ))} </tbody> </table> </div> </div> </div> )}
                
                {/* Reports Tab */}
                {activeTab === 'reports' && ( <div className="space-y-8 animate-in fade-in duration-500"> <div className="flex justify-between items-center"> <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">System Reporting</h3> <button onClick={generateTodayReport} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg hover:bg-indigo-700 transition-all"> <FileOutput size={16} className="mr-2" /> Generate "Today's Update" Text Report </button> </div> <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"> <StatCard label="Total Units" value={units.length} icon={<Home className="text-indigo-500" />} color="bg-white" /> <StatCard label="Occupied" value={units.filter(u => u.status !== 'Vacant').length} icon={<UserCheck className="text-emerald-500" />} color="bg-white" /> <StatCard label="Total Collections" value={formatINR(beneficiaries.reduce((acc, b) => acc + b.paidAmount, 0))} icon={<IndianRupee className="text-indigo-600" />} color="bg-white" /> <StatCard label="Pending Dues" value={formatINR(beneficiaries.reduce((acc, b) => acc + (b.totalCost - b.sharePaid), 0))} icon={<AlertCircle className="text-rose-500" />} color="bg-white" /> </div> <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl"> <h3 className="text-lg font-black text-slate-800 uppercase mb-6 tracking-tight">Aggregate Revenue Trend</h3> <ZoomableAreaChart series={financialTrendData} /> </div> <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden mt-8"> <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-rose-50/10"> <div> <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center"> <Archive className="w-5 h-5 mr-3 text-rose-600" /> Refund & Cancellation Ledger </h3> <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Inactive Applicants & Settlement Status</p> </div> <button onClick={downloadRefundLedgerCSV} className="px-6 py-3 bg-white border border-rose-100 text-rose-600 rounded-2xl text-[10px] font-black uppercase flex items-center shadow-lg hover:bg-rose-50 transition-all" > <FileDown size={16} className="mr-2" /> Download Ledger </button> </div> <div className="overflow-x-auto"> <table className="w-full text-left"> <thead className="bg-slate-50 font-black text-slate-400 uppercase tracking-widest border-b border-slate-100"> <tr> <th className="px-8 py-5 text-[10px]">Timeline / Reason</th> <th className="px-8 py-5 text-[10px]">Identity / Unit</th> <th className="px-8 py-5 text-[10px]">Financials (Gross/Net)</th> <th className="px-8 py-5 text-[10px]">Refund Split</th> <th className="px-8 py-5 text-[10px]">Workflow Status</th> <th className="px-8 py-5 text-[10px]">Notes</th> </tr> </thead> <tbody className="divide-y divide-slate-50"> {inactiveBeneficiaries.length === 0 ? ( <tr><td colSpan={6} className="px-8 py-8 text-center text-slate-400 text-xs italic">No inactive or withdrawn cases found.</td></tr> ) : inactiveBeneficiaries.map(b => ( <tr key={b.id} className="hover:bg-rose-50/20 transition-all"> <td className="px-8 py-4"> <p className="text-xs font-bold text-slate-700">{formatDate(b.terminationDate)}</p> <p className="text-[9px] text-rose-500 font-bold uppercase mt-0.5">{b.terminationReason || 'N/A'}</p> </td> <td className="px-8 py-4"> <p className="text-xs font-bold text-slate-800">{b.name}</p> <p className="text-[9px] font-mono text-slate-400">{b.applicationNumber} • {b.building}-{b.flatNumber}</p> </td> <td className="px-8 py-4"> <div className="flex flex-col"> <span className="text-xs font-bold text-slate-600">Paid: {formatINR((b.sharePaid || 0) + (b.waterPaid || 0) + (b.elecPaid || 0))}</span> <span className="text-[10px] text-rose-500">Penalty: -{formatINR(b.penaltyAmount || 0)}</span> <span className="text-[10px] font-black text-emerald-600 border-t border-slate-100 pt-1 mt-1">Net: {formatINR((b.beneficiaryRefundAmount || 0) + (b.bankRefundAmount || 0))}</span> </div> </td> <td className="px-8 py-4"> <div className="flex flex-col text-[10px] font-bold"> <div className="flex justify-between w-32"><span className="text-slate-400">Bank:</span> <span className="text-indigo-600">{formatINR(b.bankRefundAmount || 0)}</span></div> <div className="flex justify-between w-32"><span className="text-slate-400">Applicant:</span> <span className="text-slate-700">{formatINR(b.beneficiaryRefundAmount || 0)}</span></div> </div> </td> <td className="px-8 py-4"> <div className="space-y-1"> <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black uppercase ${b.refundApprovedByDept ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}> {b.refundApprovedByDept ? 'Dept Approved' : 'Approval Pending'} </span> {b.refundProcessed ? ( <div className="text-emerald-600 font-bold text-[10px]"> <div className="flex items-center"><CheckCircle size={12} className="mr-1"/> Processed</div> <div className="text-[8px] text-slate-400 font-mono mt-0.5">Batch: {b.refundBatchNumber || 'N/A'}</div> </div> ) : ( <div className="text-amber-600 font-bold text-[10px] flex items-center"><Clock size={12} className="mr-1"/> Processing Pending</div> )} </div> </td> <td className="px-8 py-4 max-w-xs"> <p className="text-[9px] text-slate-500 italic truncate" title={b.cancellationNotes}>{b.cancellationNotes || '-'}</p> {b.refundBankRemarks && <p className="text-[9px] text-indigo-500 italic truncate mt-1" title={b.refundBankRemarks}>Bank: {b.refundBankRemarks}</p>} </td> </tr> ))} </tbody> </table> </div> </div> </div> )}
                
                {/* Templates Tab */}
                {activeTab === 'templates' && <TemplateEditor templates={printTemplates} onUpdateTemplate={onUpdateTemplate} onResetTemplate={onResetTemplate} />}
                
                {/* Global Audit Tab */}
                {activeTab === 'global_audit' && ( <div className="space-y-6"> <div className="flex justify-between items-start bg-slate-900 p-8 rounded-[40px] shadow-2xl text-white"> <div> <h3 className="text-xl font-black uppercase tracking-tight flex items-center"> <Stethoscope className="mr-3 text-indigo-400" /> Integrity Diagnostics </h3> <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2"> Verify Data Consistency: VID Maps • Inventory Links • Uniqueness </p> </div> <div className="flex gap-4"> {healthReport && ( <div className={`px-6 py-3 rounded-2xl border text-[10px] font-black uppercase flex items-center ${ healthReport.status === 'Healthy' ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400' : 'bg-rose-500/10 border-rose-500 text-rose-400' }`}> {healthReport.status === 'Healthy' ? <CheckCircle className="w-4 h-4 mr-2" /> : <AlertCircle className="w-4 h-4 mr-2" />} {healthReport.status} </div> )} <button onClick={runIntegrityCheck} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase hover:bg-indigo-500 transition-all shadow-lg flex items-center"> <Activity size={16} className="mr-2" /> Run System Scan </button> </div> </div> {healthReport && ( <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl animate-in slide-in-from-top-4"> <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight mb-4">Diagnostic Report</h4> <div className="space-y-2 bg-slate-50 p-6 rounded-3xl font-mono text-[11px]"> {healthReport.details.map((line, i) => ( <div key={i} className={`flex items-center ${line.includes('SUCCESS') ? 'text-emerald-600' : line.includes('WARNING') ? 'text-amber-600' : line.includes('CRITICAL') ? 'text-red-600' : line.includes('GHOST') ? 'text-purple-600' : line.includes('ORPHAN') ? 'text-orange-600' : 'text-rose-600'}`}> <span className="w-2 h-2 rounded-full bg-current mr-3"></span> {line} </div> ))} </div> </div> )} <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden mt-8"> <div className="p-8 border-b border-slate-50 flex justify-between items-center"> <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">System Event Log</h3> <button onClick={downloadGlobalAuditCSV} className="text-indigo-600 text-[10px] font-black uppercase hover:underline">Download CSV</button> </div> <div className="overflow-x-auto max-h-[400px]"> <table className="w-full text-left"> <thead className="bg-slate-50 font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 sticky top-0 z-10"> <tr> <th className="px-8 py-5 text-[10px]">Timestamp</th> <th className="px-8 py-5 text-[10px]">User</th> <th className="px-8 py-5 text-[10px]">Category</th> <th className="px-8 py-5 text-[10px]">Action</th> <th className="px-8 py-5 text-[10px]">Details</th> </tr> </thead> <tbody className="divide-y divide-slate-50"> {auditLogs.length === 0 ? ( <tr><td colSpan={5} className="px-8 py-8 text-center text-slate-400 text-xs italic">No activity recorded yet.</td></tr> ) : auditLogs.map(log => ( <tr key={log.id} className="hover:bg-slate-50 transition-all"> <td className="px-8 py-4 text-[10px] font-mono text-slate-500">{new Date(log.timestamp).toLocaleString('en-IN')}</td> <td className="px-8 py-4 text-xs font-bold text-slate-700">{log.userName}</td> <td className="px-8 py-4"><span className="px-2 py-1 bg-slate-100 rounded text-[9px] font-black uppercase tracking-wide text-slate-500">{log.category}</span></td> <td className="px-8 py-4 text-xs font-bold text-indigo-600">{log.action}</td> <td className="px-8 py-4 text-xs text-slate-500 truncate max-w-xs" title={log.details}>{log.details}</td> </tr> ))} </tbody> </table> </div> </div> </div> )}
            </div>

            {/* Modals remain unchanged... */}
            {showAddProjectModal && ( <InfrastructureModal title={editingProjectId ? "Update Project Details" : "Register New Housing Project"} onClose={() => setShowAddProjectModal(false)} onSave={(data: any) => { const installments = []; const numInstallments = parseInt(data.numInstallments) || 0; for (let i = 1; i <= numInstallments; i++) { installments.push({ amount: Number(data[`installment_${i}_amount`]) || 0, deadlineDays: Number(data[`installment_${i}_deadline`]) || 0 }); } const projectData = { ...data, totalUnits: Number(data.totalUnits), numBuildings: Number(data.numBuildings), challanDeadlineDays: Number(data.challanDeadlineDays), challanAmount: Number(data.challanAmount), societyDepositRate: Number(data.societyDepositRate), securityDeposit: Number(data.securityDeposit), onlyFlatCost: Number(data.onlyFlatCost), installments }; delete projectData.waterDepositRate; delete projectData.electricDepositRate; if (editingProjectId) onUpdateProject({ ...projects.find(p => p.id === editingProjectId)!, ...projectData }); else onAddProject({ id: `P-${Date.now()}`, ...projectData, address: '', city: 'Pimpri-Chinchwad', pincode: '' }); setShowAddProjectModal(false); }}> <ProjectRegistrationFields initialData={editingProjectId ? projects.find(p => p.id === editingProjectId) : undefined} /> </InfrastructureModal> )} {showEditMasterBenModal && ( <InfrastructureModal title="Edit Beneficiary Record" onClose={() => setShowEditMasterBenModal(false)} onSave={(data: any) => { const ben = beneficiaries.find(b => b.id === editingMasterBenId); if (ben) { const targetProject = projects.find(p => p.name === data.project); const targetUnit = units.find(u => u.projectId === (targetProject?.id || '') && u.buildingName.toLowerCase().trim() === data.building.toLowerCase().trim() && u.flatNumber.toLowerCase().trim() === data.flatNumber.toLowerCase().trim()); if (!targetUnit) { alert(`Mapping Error: Unit ${data.building}-${data.flatNumber} does not exist in Project ${data.project}.`); return; } if (targetUnit.id !== ben.unitId) { if (targetUnit.status !== UnitStatus.Vacant && targetUnit.beneficiaryId !== ben.id) { if(!window.confirm(`Unit ${targetUnit.flatNumber} is occupied! Force allocation?`)) return; } const oldUnit = units.find(u => u.id === ben.unitId); if (oldUnit) { onUpdateUnit({ ...oldUnit, status: UnitStatus.Vacant, beneficiaryId: undefined }); } onUpdateUnit({ ...targetUnit, status: (data.status === BeneficiaryStatus.PossessionGiven ? UnitStatus.PossessionGiven : UnitStatus.Allotted), beneficiaryId: ben.id }); } onUpdateBeneficiary({ ...ben, name: data.name, contactNumber: data.contactNumber, address: data.address, applicationNumber: data.applicationNumber, virtualAccountId: data.virtualAccountId, status: data.status as BeneficiaryStatus, building: data.building, flatNumber: data.flatNumber, project: data.project, unitId: targetUnit.id }); } setShowEditMasterBenModal(false); }} > <BeneficiaryEditFields initialData={beneficiaries.find(b => b.id === editingMasterBenId)} projectOptions={projects} statusOptions={Object.values(BeneficiaryStatus)} /> </InfrastructureModal> )} {showAddBuildingModal && activeProject && ( <InfrastructureModal title={editingBuildingId ? `Update Building ${buildings.find(b => b.id === editingBuildingId)?.name}` : `Manage Building for ${activeProject.name}`} onClose={() => setShowAddBuildingModal(false)} onSave={(data: any) => { const bId = editingBuildingId || `B-${Date.now()}`; const floorsCount = parseInt(data.floors); const upf = parseInt(data.unitsPerFloor); const waterRate = Number(data.waterDepositRate); const elecRate = Number(data.electricDepositRate); const totalCostToCollect = Number(data.totalFlatCostToCollect); const newUnits: Unit[] = []; const floorMapping: string[] = []; for(let f=1; f<=floorsCount; f++) { const floorKey = `floor_${f}_flats`; const manualFlats = (data[floorKey] as string) || ''; floorMapping.push(manualFlats); const flatList = manualFlats.split(',').map(s => s.trim()).filter(s => s.length > 0); flatList.forEach(flatNo => { newUnits.push({ id: `U-${bId}-${flatNo}`, projectId: activeProject.id, buildingId: bId, buildingName: data.name, floor: f, flatNumber: flatNo, carpetArea: 323, cost: totalCostToCollect || 1664173, status: UnitStatus.Vacant }); }); } if (editingBuildingId) { onUpdateBuilding({ id: bId, projectId: activeProject.id, ...data, floors: floorsCount, unitsPerFloor: upf, waterDepositRate: waterRate, electricDepositRate: elecRate, totalFlatCostToCollect: totalCostToCollect, floorFlatMap: floorMapping }); } else { onAddBuilding({ id: bId, projectId: activeProject.id, ...data, floors: floorsCount, unitsPerFloor: upf, waterDepositRate: waterRate, electricDepositRate: elecRate, totalFlatCostToCollect: totalCostToCollect, floorFlatMap: floorMapping }, newUnits); } setShowAddBuildingModal(false); }}> <BuildingManagementFields initialData={editingBuildingId ? buildings.find(b => b.id === editingBuildingId) : undefined} /> </InfrastructureModal> )} {showAddUserModal && ( <InfrastructureModal title={editingUserId ? "Update Staff Credentials" : "Create New Staff Account"} onClose={() => setShowAddUserModal(false)} onSave={(data: any) => { const userData = { ...data, isActive: data.isActive === 'on', failedLoginAttempts: 0, isBlocked: false }; if (editingUserId) onUpdateUser({ ...users.find(u => u.id === editingUserId)!, ...userData }); else onAddUser({ id: `U-${Date.now()}`, ...userData }); setShowAddUserModal(false); }}> <div className="space-y-6"> <InputField label="Staff Full Name" name="name" defaultValue={editingUserId ? users.find(u => u.id === editingUserId)?.name : ''} /> <InputField label="System Username" name="username" defaultValue={editingUserId ? users.find(u => u.id === editingUserId)?.username : ''} /> <InputField label="Access Password" name="password" type="password" defaultValue={editingUserId ? users.find(u => u.id === editingUserId)?.password : ''} /> <div className="space-y-1"> <label htmlFor="role" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">System Role</label> <select name="role" id="role" defaultValue={editingUserId ? users.find(u => u.id === editingUserId)?.role : 'Staff'} className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold focus:bg-white outline-none"> <option value="Admin">Admin</option> <option value="Staff">Staff</option> <option value="Dashboard">Dashboard</option> <option value="Key Handover">Key Handover</option> <option value="Legal">Legal</option> </select> </div> <div className="flex items-center gap-3"> <input type="checkbox" name="isActive" id="isActive" defaultChecked={editingUserId ? users.find(u => u.id === editingUserId)?.isActive : true} className="w-5 h-5 rounded border-slate-200" /> <label htmlFor="isActive" className="text-xs font-bold text-slate-600 uppercase tracking-widest">Enable Account</label> </div> </div> </InfrastructureModal> )} {showImportModal && ( <InfrastructureModal title="Bulk Allottee Ingestion" onClose={() => setShowImportModal(false)} onSave={handleBulkImport}> <div className="space-y-6"> <div className="p-6 bg-amber-50 border border-amber-200 rounded-[32px] flex items-start gap-4"> <AlertCircle className="text-amber-600 shrink-0 mt-1" size={20} /> <div> <h4 className="text-[10px] font-black uppercase text-amber-800 tracking-widest mb-1">Mapping Protocol</h4> <p className="text-[11px] text-amber-700 leading-relaxed"> Format: <b>App No | Name | Contact | Address | wing/Building | Allocated No | Project Name | VID | Status</b><br/> <span className="font-bold text-rose-600 mt-1 block">CRITICAL: Projects and Units must be created in the "Inventory" tab BEFORE importing allottees.</span> The system requires the flat to exist to link the beneficiary. </p> </div> </div> <textarea id="importRaw" name="importRaw" aria-label="Bulk Import CSV Data" value={importRaw} onChange={(e) => setImportRaw(e.target.value)} className="w-full h-80 bg-slate-50 border border-slate-200 rounded-[32px] p-8 font-mono text-[11px] text-slate-600 focus:ring-8 focus:ring-indigo-500/5 outline-none transition-all resize-none" placeholder="105920210000615, Alka Bibhishan Shinde, 8888528592, Nagarjun sagar, A, 1008, EWS Kiwale, KIWAL25Z590615, Winner" /> <div className="flex justify-between items-center text-[10px] font-black uppercase text-slate-400"> <span>Detected: {importRaw.trim() ? importRaw.trim().split('\n').length : 0} Rows</span> <button type="button" onClick={() => setImportRaw('')} className="hover:text-rose-500 transition-colors">Clear Input</button> </div> </div> </InfrastructureModal> )}
        </div>
    );
};

// ... helper components remain the same ...
const TabButton = ({ active, onClick, icon, label }: any) => (
    <button 
        onClick={onClick}
        className={`flex items-center gap-2 px-6 py-4 rounded-t-2xl transition-all font-black text-[10px] uppercase tracking-widest ${
            active ? 'bg-slate-50/50 text-white border-b-4 border-indigo-500' : 'text-slate-400 hover:text-white hover:bg-slate-800'
        }`}
    >
        {icon} <span>{label}</span>
    </button>
);

const BrandingSection = ({ title, icon, children }: any) => (
    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl">
        <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight mb-6 flex items-center">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl mr-3">{icon}</span> {title}
        </h4>
        {children}
    </div>
);

const StatCard = ({ label, value, icon, color }: any) => (
    <div className={`p-6 rounded-[32px] border shadow-sm flex items-center justify-between transition-all ${color}`}>
        <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
            <p className="text-2xl font-black text-slate-800">{value}</p>
        </div>
        <div className="p-4 bg-slate-50 rounded-2xl shadow-sm">{icon}</div>
    </div>
);

const InfrastructureModal = ({ title, onClose, onSave, children }: any) => {
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const formData = new FormData(e.target as HTMLFormElement);
        const data = Object.fromEntries(formData.entries());
        onSave(data);
    };

    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-2xl rounded-[48px] shadow-2xl flex flex-col max-h-[90vh]">
                <div className="p-8 border-b border-slate-50 flex justify-between items-center">
                    <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{title}</h3>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400"><X size={24} /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-8">
                    <form id="infra-form" onSubmit={handleSubmit} className="space-y-6">
                        {children}
                    </form>
                </div>
                <div className="p-8 border-t border-slate-50 bg-slate-50/50">
                    <button form="infra-form" type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all">
                        Save Changes
                    </button>
                </div>
            </div>
        </div>
    );
};

const InputField = ({ label, name, type = "text", defaultValue, required, placeholder, onChange, value }: any) => (
    <div className="space-y-1">
        <label htmlFor={name} className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</label>
        <input 
            id={name}
            name={name} 
            type={type} 
            defaultValue={defaultValue} 
            value={value}
            onChange={onChange}
            required={required}
            placeholder={placeholder}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
        />
    </div>
);

const ProjectRegistrationFields = ({ initialData }: { initialData?: Project }) => {
    const [numInstallments, setNumInstallments] = useState(initialData?.installments?.length || 0);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
                <InputField label="Project Name" name="name" defaultValue={initialData?.name} required />
                <InputField label="Scheme Type" name="schemeType" defaultValue={initialData?.schemeType} required />
            </div>
            <div className="grid grid-cols-3 gap-6">
                <InputField label="Total Units" name="totalUnits" type="number" defaultValue={initialData?.totalUnits} required />
                <InputField label="Buildings" name="numBuildings" type="number" defaultValue={initialData?.numBuildings} required />
                <InputField label="Logo URL" name="logoUrl" defaultValue={initialData?.logoUrl} />
            </div>
            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Financial Configuration (Global)</h4>
                <div className="grid grid-cols-2 gap-6">
                    <InputField label="Base Flat Cost" name="onlyFlatCost" type="number" defaultValue={initialData?.onlyFlatCost || 0} />
                    <InputField label="Security Deposit" name="securityDeposit" type="number" defaultValue={initialData?.securityDeposit || 10000} />
                </div>
                <div className="grid grid-cols-3 gap-6">
                    <InputField label="Booking Amount" name="challanAmount" type="number" defaultValue={initialData?.challanAmount} />
                    <InputField label="Booking Deadline (Days)" name="challanDeadlineDays" type="number" defaultValue={initialData?.challanDeadlineDays || 15} />
                    <InputField label="Society Fee" name="societyDepositRate" type="number" defaultValue={initialData?.societyDepositRate || 10000} />
                </div>
            </div>
            
            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Installment Schedule</h4>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Count:</span>
                        <input 
                            id="numInstallments"
                            type="number" 
                            name="numInstallments"
                            className="w-16 bg-white border border-slate-200 rounded-lg p-1 text-xs font-bold text-center"
                            value={numInstallments}
                            onChange={(e) => setNumInstallments(Math.max(0, parseInt(e.target.value) || 0))}
                        />
                    </div>
                </div>
                
                {numInstallments > 0 ? (
                    <div className="space-y-3">
                        {Array.from({ length: numInstallments }).map((_, idx) => (
                            <div key={idx} className="grid grid-cols-2 gap-4 bg-white p-3 rounded-xl border border-slate-100">
                                <InputField 
                                    label={`Installment ${idx + 1} Amount (₹)`} 
                                    name={`installment_${idx + 1}_amount`} 
                                    type="number" 
                                    defaultValue={initialData?.installments?.[idx]?.amount || 0} 
                                />
                                <InputField 
                                    label={`Deadline (Days from Allotment)`} 
                                    name={`installment_${idx + 1}_deadline`} 
                                    type="number" 
                                    defaultValue={initialData?.installments?.[idx]?.deadlineDays || 30} 
                                />
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-[10px] text-slate-400 italic text-center py-2">No additional installments configured.</p>
                )}
            </div>

            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Contact Info</h4>
                <div className="grid grid-cols-2 gap-6">
                    <InputField label="Contact Person" name="contactPersonName" defaultValue={initialData?.contactPersonName} />
                    <InputField label="Phone Number" name="contactPersonPhone" defaultValue={initialData?.contactPersonPhone} />
                </div>
            </div>
        </div>
    );
};

const BuildingManagementFields = ({ initialData }: { initialData?: Building }) => {
    const [floors, setFloors] = useState(initialData?.floors || 1);

    return (
        <div className="space-y-6">
            <InputField label="Building / Wing Name" name="name" defaultValue={initialData?.name} required />
            <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                    <label htmlFor="floors" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Floors</label>
                    <input 
                        id="floors"
                        name="floors" 
                        type="number" 
                        value={floors}
                        required
                        onChange={(e) => setFloors(parseInt(e.target.value) || 0)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                    />
                </div>
                <InputField label="Units Per Floor" name="unitsPerFloor" type="number" defaultValue={initialData?.unitsPerFloor} required />
            </div>

            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Unit Configuration (Flat Numbers)</h4>
                <p className="text-[10px] text-slate-400">Enter flat numbers separated by comma for each floor.</p>
                
                <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                    {Array.from({ length: Math.max(0, floors) }).map((_, i) => (
                        <InputField 
                            key={i}
                            label={`Floor ${i + 1}`} 
                            name={`floor_${i + 1}_flats`} 
                            defaultValue={initialData?.floorFlatMap?.[i] || ''} 
                            placeholder={`e.g. ${(i+1)}01, ${(i+1)}02...`}
                        />
                    ))}
                </div>
            </div>

            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Utility & Total Costs</h4>
                <div className="grid grid-cols-2 gap-6">
                    <InputField label="Water Deposit" name="waterDepositRate" type="number" defaultValue={initialData?.waterDepositRate} />
                    <InputField label="Electric Deposit" name="electricDepositRate" type="number" defaultValue={initialData?.electricDepositRate} />
                </div>
                <InputField label="Total Collectable (Flat+Water+Elec)" name="totalFlatCostToCollect" type="number" defaultValue={initialData?.totalFlatCostToCollect} />
            </div>
        </div>
    );
};

const BeneficiaryEditFields = ({ initialData, projectOptions, statusOptions }: any) => (
    <div className="space-y-6">
        <div className="grid grid-cols-2 gap-6">
            <InputField label="Full Name" name="name" defaultValue={initialData?.name} required />
            <InputField label="Application No" name="applicationNumber" defaultValue={initialData?.applicationNumber} required />
        </div>
        <div className="grid grid-cols-2 gap-6">
            <InputField label="Contact" name="contactNumber" defaultValue={initialData?.contactNumber} required />
            <InputField label="Virtual ID" name="virtualAccountId" defaultValue={initialData?.virtualAccountId} required />
        </div>
        <InputField label="Address" name="address" defaultValue={initialData?.address} />
        
        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
            <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Allocation Mapping</h4>
            <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                    <label htmlFor="project" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Project</label>
                    <select id="project" name="project" defaultValue={initialData?.project} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none">
                        {projectOptions.map((p: Project) => <option key={p.id} value={p.name}>{p.name}</option>)}
                    </select>
                </div>
                <InputField label="Building" name="building" defaultValue={initialData?.building} required />
                <InputField label="Flat Number" name="flatNumber" defaultValue={initialData?.flatNumber} required />
            </div>
            <div className="space-y-1">
                <label htmlFor="status" className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</label>
                <select id="status" name="status" defaultValue={initialData?.status} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none">
                    {statusOptions.map((s: string) => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>
        </div>
    </div>
);
