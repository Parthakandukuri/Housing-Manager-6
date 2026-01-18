
// ... imports remain same ...
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Beneficiary, BeneficiaryStatus, SystemConfig } from '../types';
import { 
    Search, Scale, FileCheck, Clock, User, Phone, MapPin, Save, 
    CheckCircle, Eye, Calendar, Landmark, X, CreditCard, 
    FileSignature, FileUp, Briefcase, ClipboardList, PenTool, 
    Stamp, AlertTriangle, Users as UsersIcon, ArrowLeft, 
    Home as HomeIcon, FileText, UploadCloud, ChevronRight, RefreshCw,
    Download, GitMerge, File, Edit3, Filter, LayoutGrid, FileArchive
} from 'lucide-react';
import { formatDate } from '../utils';

interface LegalModuleProps {
// ... rest of the file ...
  beneficiaries: Beneficiary[];
  systemConfig: SystemConfig;
  onUpdate: (b: Beneficiary) => void;
  onViewDoc: (type: string, b: Beneficiary) => void;
  userRole: string;
}

type StatusFilter = 'all' | 'approached' | 'draft' | 'signed' | 'registered';

// ... helper components remain same ...
const getHierarchyStatus = (b: Beneficiary) => {
    if (b.reg_HandoverDeptDate) return { label: 'Dept. Handover', color: 'bg-indigo-600 text-white', step: 7 };
    if (b.reg_AgreementNumber) return { label: 'Registered', color: 'bg-green-600 text-white', step: 6 };
    if (b.reg_SignedDraftHandoverDate) return { label: 'Signed Drafts', color: 'bg-purple-600 text-white', step: 5 };
    if (b.reg_DraftReceivedDate) return { label: 'Drafts Received', color: 'bg-orange-600 text-white', step: 4 };
    if (b.reg_DraftPreparedDate) return { label: 'Draft Ready', color: 'bg-amber-600 text-white', step: 3 };
    if (b.reg_AdvancePaymentDate) return { label: 'Adv. Payment', color: 'bg-blue-600 text-white', step: 2 };
    if (b.reg_ApplicantApproachedDate) return { label: 'Approached', color: 'bg-slate-600 text-white', step: 1 };
    return { label: 'New Case', color: 'bg-gray-100 text-gray-500', step: 0 };
};

const WorkflowStep = ({ number, title, children, active, completed, date }: { number: number, title: string, children?: React.ReactNode, active: boolean, completed: boolean, date?: string }) => (
    <div className="relative pl-10 md:pl-12 pb-8 last:pb-0 animate-in fade-in duration-300">
        <div className={`absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-black z-10 border-2 transition-all duration-300 ${
            completed ? 'bg-green-500 text-white border-green-500 shadow-lg shadow-green-100' : 
            active ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-100' : 
            'bg-white text-gray-300 border-gray-200'
        }`}>
            {completed ? <CheckCircle size={16} /> : number}
        </div>
        <div className={`bg-white p-5 rounded-[24px] border transition-all duration-300 ${active ? 'border-indigo-200 shadow-xl shadow-indigo-50/50 ring-1 ring-indigo-50' : 'border-gray-100 shadow-sm opacity-80'}`}>
            <div className="flex justify-between items-start mb-4">
                <h4 className={`text-sm font-black flex items-center uppercase tracking-tight ${active ? 'text-indigo-900' : 'text-gray-400'}`}>
                    {title}
                </h4>
                {completed && date && <span className="text-[9px] font-black text-slate-400 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100 uppercase tracking-widest">{formatDate(date)}</span>}
            </div>
            <div className={active ? 'block' : 'hidden'}>
                {children}
            </div>
            {!active && completed && (
                 <p className="text-[10px] text-green-600 font-bold uppercase tracking-widest flex items-center">
                    <CheckCircle size={10} className="mr-1.5" /> Milestone Achieved
                 </p>
            )}
        </div>
    </div>
);

const StepInput = ({ label, id, type, value, onChange, placeholder }: { label: string, id: string, type: string, value: any, onChange: (e: any) => void, placeholder?: string }) => (
    <div className="flex flex-col">
        <label htmlFor={id} className="text-[10px] uppercase font-black text-slate-400 mb-1.5 tracking-widest">{label}</label>
        <input 
            id={id}
            name={id}
            type={type} 
            placeholder={placeholder}
            className="border border-slate-200 rounded-xl p-3 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none w-full bg-slate-50 focus:bg-white transition-all shadow-inner"
            value={value || ''}
            onChange={onChange}
        />
    </div>
);

// ... Main Component ...
export const LegalModule: React.FC<LegalModuleProps> = ({ beneficiaries, systemConfig, onUpdate, onViewDoc, userRole }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [tempAlternateNumbers, setTempAlternateNumbers] = useState<string[]>(['', '']);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [editingContacts, setEditingContacts] = useState(false);
    
    const [regForm, setRegForm] = useState<Partial<Beneficiary>>({});

    // ... (Hooks for Filtering, Counts etc remain same) ...
    const selectedBeneficiary = beneficiaries.find(b => b.id === selectedId);
    const baseList = useMemo(() => beneficiaries.filter(b => !!b.allotmentPrintDate), [beneficiaries]);
    const counts = useMemo(() => {
        return {
            all: baseList.length,
            approached: baseList.filter(b => !!b.reg_ApplicantApproachedDate).length,
            draft: baseList.filter(b => !!b.reg_DraftPreparedDate).length,
            signed: baseList.filter(b => !!b.reg_SignedDraftHandoverDate).length,
            registered: baseList.filter(b => !!b.reg_AgreementNumber).length
        };
    }, [baseList]);
    const filteredList = useMemo(() => {
        return baseList.filter(b => {
            const matchesSearch = (b.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                   b.applicationNumber.toLowerCase().includes(searchTerm.toLowerCase()));
            
            let matchesFilter = true;
            if (statusFilter === 'approached') matchesFilter = !!b.reg_ApplicantApproachedDate;
            else if (statusFilter === 'draft') matchesFilter = !!b.reg_DraftPreparedDate;
            else if (statusFilter === 'signed') matchesFilter = !!b.reg_SignedDraftHandoverDate;
            else if (statusFilter === 'registered') matchesFilter = !!b.reg_AgreementNumber;

            return matchesSearch && matchesFilter;
        });
    }, [baseList, searchTerm, statusFilter]);

    useEffect(() => {
        if (selectedBeneficiary) {
            setRegForm({
                reg_ApplicantApproachedDate: selectedBeneficiary.reg_ApplicantApproachedDate || '',
                reg_AdvancePaymentAmt: selectedBeneficiary.reg_AdvancePaymentAmt || 0,
                reg_AdvancePaymentDate: selectedBeneficiary.reg_AdvancePaymentDate || '',
                reg_DraftPreparedDate: selectedBeneficiary.reg_DraftPreparedDate || '',
                reg_DraftReceivedDate: selectedBeneficiary.reg_DraftReceivedDate || '', 
                reg_SignedDraftHandoverDate: selectedBeneficiary.reg_SignedDraftHandoverDate || '',
                reg_SignedCopyReceivedDate: selectedBeneficiary.reg_SignedCopyReceivedDate || '',
                reg_FinalPaymentAmt: selectedBeneficiary.reg_FinalPaymentAmt || 0,
                reg_FinalPaymentDate: selectedBeneficiary.reg_FinalPaymentDate || '',
                reg_AgreementRegDate: selectedBeneficiary.reg_AgreementRegDate || '',
                reg_AgreementNumber: selectedBeneficiary.reg_AgreementNumber || '',
                reg_AgreementScanUploaded: selectedBeneficiary.reg_AgreementScanUploaded || false,
                regAgreementDocPath: selectedBeneficiary.regAgreementDocPath || '', // Load path
                reg_HandoverDeptDate: selectedBeneficiary.reg_HandoverDeptDate || '',
                reg_HandoverType: selectedBeneficiary.reg_HandoverType || (systemConfig.handoverProtocols[0] || 'Direct'),
                registrationReady: selectedBeneficiary.registrationReady || false
            });
            const existing = selectedBeneficiary.alternateContactNumbers || [];
            const padded = [existing[0] || '', existing[1] || '']; 
            setTempAlternateNumbers(padded);
        }
    }, [selectedId, selectedBeneficiary, systemConfig]);

    const handleFormChange = (field: keyof Beneficiary, value: any) => {
        setRegForm(prev => ({ ...prev, [field]: value }));
    };

    const handleSaveRegStatus = () => {
        if (!selectedBeneficiary) return;
        const validContacts = tempAlternateNumbers.filter(n => n.trim().length > 0);
        
        onUpdate({
            ...selectedBeneficiary,
            ...regForm,
            agreementExecuted: !!regForm.reg_AgreementNumber,
            alternateContactNumbers: validContacts
        });
        setEditingContacts(false);
        alert("Case history updated successfully.");
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !selectedBeneficiary) return;
        
        setIsUploading(true);
        
        // REAL Upload Logic
        const formData = new FormData();
        formData.append('file', file);
        
        try {
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            
            if (res.ok) {
                const data = await res.json();
                handleFormChange('reg_AgreementScanUploaded', true);
                handleFormChange('regAgreementDocPath', data.path);
                
                // Persist immediately to avoid losing the path if user navigates away
                onUpdate({ 
                    ...selectedBeneficiary, 
                    ...regForm, 
                    reg_AgreementScanUploaded: true,
                    regAgreementDocPath: data.path 
                });
                alert(`File "${file.name}" securely archived at ${data.path}`);
            } else {
                alert("Upload failed. Please check server status.");
            }
        } catch (error) {
            console.error("Upload error", error);
            alert("Network error during upload.");
        } finally {
            setIsUploading(false);
        }
    };

    const handleDownloadPDF = () => {
        if (regForm.regAgreementDocPath) {
            window.open(regForm.regAgreementDocPath, '_blank');
        } else {
            alert("Document path missing. The file may have been uploaded before the secure archive was initialized.");
        }
    };

    // ... (Export logic remains same) ...
    const handleExcelExport = () => {
        // ... (Existing export logic) ...
        const headers = [
            "Beneficiary Name", "Application No", "Project", "Flat", "Contact", "Alt Contact 1", "Alt Contact 2", "Status", "Step", 
            "Reg Number", "Reg Date", "Handover Date", "Cancellation",
            "Approached Date", "Adv Payment Date", "Adv Payment Amt", 
            "Draft Prep Date", "Draft Received Date", "Signed Draft Handover Date", 
            "Signed Copy Recv Date", "Final Payment Date", "Final Payment Amt",
            "Handover Protocol", "Scan Uploaded"
        ];
        
        const rows = filteredList.map(b => {
            const alt1 = b.alternateContactNumbers?.[0] || '';
            const alt2 = b.alternateContactNumbers?.[1] || '';
            return [
                `"${b.name}"`,
                b.applicationNumber,
                b.project,
                `${b.building}-${b.flatNumber}`,
                b.contactNumber,
                alt1,
                alt2,
                b.status,
                getHierarchyStatus(b).label,
                b.reg_AgreementNumber || '-',
                b.reg_AgreementRegDate ? formatDate(b.reg_AgreementRegDate) : '-',
                b.reg_HandoverDeptDate ? formatDate(b.reg_HandoverDeptDate) : '-',
                [BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status) ? 'YES' : 'NO',
                b.reg_ApplicantApproachedDate ? formatDate(b.reg_ApplicantApproachedDate) : '-',
                b.reg_AdvancePaymentDate ? formatDate(b.reg_AdvancePaymentDate) : '-',
                b.reg_AdvancePaymentAmt || 0,
                b.reg_DraftPreparedDate ? formatDate(b.reg_DraftPreparedDate) : '-',
                b.reg_DraftReceivedDate ? formatDate(b.reg_DraftReceivedDate) : '-',
                b.reg_SignedDraftHandoverDate ? formatDate(b.reg_SignedDraftHandoverDate) : '-',
                b.reg_SignedCopyReceivedDate ? formatDate(b.reg_SignedCopyReceivedDate) : '-',
                b.reg_FinalPaymentDate ? formatDate(b.reg_FinalPaymentDate) : '-',
                b.reg_FinalPaymentAmt || 0,
                b.reg_HandoverType || '-',
                b.reg_AgreementScanUploaded ? 'YES' : 'NO'
            ].join(',')
        });
        
        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Legal_Registry_Full_Export_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    const handleZipExport = () => {
        alert(`Generating ZIP for scanned documents... \n\n(Note: This requires backend batch processing enabled in system config)`);
    };

    const isRejectedSelected = selectedBeneficiary && [BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(selectedBeneficiary.status);

    return (
        <div className="flex h-full bg-white rounded-3xl shadow-xl overflow-hidden animate-in fade-in duration-500">
            {/* Sidebar */}
            <div className="w-96 bg-slate-50 border-r border-slate-100 flex flex-col">
                <div className="p-6 border-b border-slate-100 bg-white">
                    <h3 className="text-lg font-black text-slate-800 flex items-center uppercase tracking-tight mb-4">
                        <Scale className="w-5 h-5 mr-2 text-indigo-600" /> Legal Registry
                    </h3>
                    
                    {/* Summary Cards acting as Filters */}
                    <div className="grid grid-cols-2 gap-2 mb-4">
                        <StatusCountCard label="All" count={counts.all} active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} />
                        <StatusCountCard label="Approached" count={counts.approached} active={statusFilter === 'approached'} onClick={() => setStatusFilter('approached')} />
                        <StatusCountCard label="Drafting" count={counts.draft} active={statusFilter === 'draft'} onClick={() => setStatusFilter('draft')} />
                        <StatusCountCard label="Signed" count={counts.signed} active={statusFilter === 'signed'} onClick={() => setStatusFilter('signed')} />
                        <StatusCountCard label="Registered" count={counts.registered} active={statusFilter === 'registered'} onClick={() => setStatusFilter('registered')} className="col-span-2" />
                    </div>

                    <div className="relative mb-2">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input 
                            type="text" 
                            name="search"
                            aria-label="Search cases"
                            placeholder="Search by Name or App No..." 
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoComplete="off"
                        />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {filteredList.length === 0 ? (
                        <div className="p-10 text-center text-slate-400 text-xs italic">No cases found matching filters.</div>
                    ) : (
                        filteredList.map(b => {
                            const isRejected = [BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status);
                            return (
                                <div 
                                    key={b.id}
                                    onClick={() => setSelectedId(b.id)}
                                    className={`p-4 border-b border-slate-100 cursor-pointer transition-all hover:bg-white group ${
                                        selectedId === b.id ? 'bg-white border-l-4 border-l-indigo-600 shadow-sm' : 'opacity-80 hover:opacity-100'
                                    } ${isRejected ? 'bg-rose-50/50 hover:bg-rose-50' : ''}`}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <span className={`text-xs font-bold ${isRejected ? 'text-rose-700' : 'text-slate-700'} group-hover:text-indigo-600 truncate max-w-[150px]`}>{b.name}</span>
                                        <span className={`text-[8px] px-1.5 py-0.5 rounded uppercase font-black ${isRejected ? 'bg-rose-100 text-rose-600' : getHierarchyStatus(b).color}`}>
                                            {isRejected ? 'Cancelled' : `Step ${getHierarchyStatus(b).step}`}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center mt-1">
                                        <span className="text-[10px] text-slate-400 font-mono">{b.applicationNumber}</span>
                                        <span className="text-[9px] text-slate-500 font-bold uppercase truncate max-w-[120px]">{b.building}-{b.flatNumber}</span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col bg-slate-50/30">
                {selectedBeneficiary ? (
                    <div className="flex-1 overflow-y-auto p-8">
                        {/* ... Header and Workflow sections remain visually similar, just functional updates below ... */}
                        <div className="flex justify-between items-center mb-8">
                            <div>
                                <h2 className={`text-2xl font-black tracking-tight ${isRejectedSelected ? 'text-rose-600' : 'text-slate-800'}`}>
                                    {selectedBeneficiary.name}
                                    {isRejectedSelected && <span className="ml-3 text-sm bg-rose-100 text-rose-600 px-3 py-1 rounded-full uppercase tracking-widest align-middle">Cancelled</span>}
                                </h2>
                                <p className="text-xs text-slate-500 font-bold mt-1 uppercase tracking-widest">
                                    Project: {selectedBeneficiary.project} • Unit: {selectedBeneficiary.building}-{selectedBeneficiary.flatNumber}
                                </p>
                            </div>
                            <div className="flex gap-3">
                                {(regForm.reg_AgreementScanUploaded || selectedBeneficiary.reg_AgreementScanUploaded) && (
                                    <button onClick={handleDownloadPDF} className="flex items-center px-4 py-2 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-100 transition-all shadow-sm">
                                        <File size={14} className="mr-2" /> View PDF
                                    </button>
                                )}
                                {userRole === 'Admin' && (
                                    <>
                                        <button onClick={handleZipExport} className="flex items-center px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm">
                                            <FileArchive size={14} className="mr-2" /> Export Scans (ZIP)
                                        </button>
                                        <button onClick={handleExcelExport} className="flex items-center px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm">
                                            <Download size={14} className="mr-2" /> Export Legal Data
                                        </button>
                                    </>
                                )}
                                <button 
                                    onClick={handleSaveRegStatus}
                                    className="flex items-center px-6 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                                >
                                    <Save size={14} className="mr-2" /> Save Progress
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                            <div className="xl:col-span-2 space-y-8">
                                {/* Workflow Section */}
                                <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
                                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-8 flex items-center">
                                        <GitMerge size={16} className="mr-2" /> Registration Workflow
                                    </h3>
                                    <div className="border-l-2 border-slate-100 ml-4 space-y-2">
                                        {/* Steps 1-5 remain same as previous code, collapsed for brevity */}
                                        <WorkflowStep 
                                            number={1} title="Applicant Approached & Verified" active={true} completed={!!regForm.reg_ApplicantApproachedDate} date={regForm.reg_ApplicantApproachedDate}
                                        >
                                            <div className="grid grid-cols-2 gap-4">
                                                <StepInput id="reg_ApplicantApproachedDate" label="Date of Approach" type="date" value={regForm.reg_ApplicantApproachedDate} onChange={(e: any) => handleFormChange('reg_ApplicantApproachedDate', e.target.value)} />
                                            </div>
                                        </WorkflowStep>
                                        <WorkflowStep 
                                            number={2} title="Advance Payment (Stamp Duty)" active={!!regForm.reg_ApplicantApproachedDate} completed={!!regForm.reg_AdvancePaymentDate} date={regForm.reg_AdvancePaymentDate}
                                        >
                                            <div className="grid grid-cols-2 gap-4">
                                                <StepInput id="reg_AdvancePaymentDate" label="Payment Date" type="date" value={regForm.reg_AdvancePaymentDate} onChange={(e: any) => handleFormChange('reg_AdvancePaymentDate', e.target.value)} />
                                                <StepInput id="reg_AdvancePaymentAmt" label="Amount (₹)" type="number" value={regForm.reg_AdvancePaymentAmt} onChange={(e: any) => handleFormChange('reg_AdvancePaymentAmt', Number(e.target.value))} />
                                            </div>
                                        </WorkflowStep>
                                        <WorkflowStep 
                                            number={3} title="Agreement Draft Preparation" active={!!regForm.reg_AdvancePaymentDate} completed={!!regForm.reg_DraftPreparedDate} date={regForm.reg_DraftPreparedDate}
                                        >
                                            <StepInput id="reg_DraftPreparedDate" label="Draft Ready Date" type="date" value={regForm.reg_DraftPreparedDate} onChange={(e: any) => handleFormChange('reg_DraftPreparedDate', e.target.value)} />
                                        </WorkflowStep>
                                        <WorkflowStep 
                                            number={4} title="Received Drafts to Dept" active={!!regForm.reg_DraftPreparedDate} completed={!!regForm.reg_DraftReceivedDate} date={regForm.reg_DraftReceivedDate}
                                        >
                                            <StepInput id="reg_DraftReceivedDate" label="Received Date" type="date" value={regForm.reg_DraftReceivedDate} onChange={(e: any) => handleFormChange('reg_DraftReceivedDate', e.target.value)} />
                                        </WorkflowStep>
                                        <WorkflowStep 
                                            number={5} title="Signed Drafts Handed On" active={!!regForm.reg_DraftReceivedDate} completed={!!regForm.reg_SignedDraftHandoverDate} date={regForm.reg_SignedDraftHandoverDate}
                                        >
                                            <StepInput id="reg_SignedDraftHandoverDate" label="Handed Over Date" type="date" value={regForm.reg_SignedDraftHandoverDate} onChange={(e: any) => handleFormChange('reg_SignedDraftHandoverDate', e.target.value)} />
                                        </WorkflowStep>

                                        {/* Step 6: File Upload Implementation */}
                                        <WorkflowStep 
                                            number={6} 
                                            title="Execution & Registration" 
                                            active={!!regForm.reg_SignedDraftHandoverDate} 
                                            completed={!!regForm.reg_AgreementNumber}
                                            date={regForm.reg_AgreementRegDate}
                                        >
                                            <div className="space-y-4">
                                                <div className="grid grid-cols-2 gap-4">
                                                    <StepInput 
                                                        id="reg_AgreementRegDate"
                                                        label="Registration Date" 
                                                        type="date" 
                                                        value={regForm.reg_AgreementRegDate} 
                                                        onChange={(e: any) => handleFormChange('reg_AgreementRegDate', e.target.value)} 
                                                    />
                                                    <StepInput 
                                                        id="reg_AgreementNumber"
                                                        label="Agreement No / Reg Index No" 
                                                        type="text" 
                                                        value={regForm.reg_AgreementNumber} 
                                                        onChange={(e: any) => handleFormChange('reg_AgreementNumber', e.target.value)} 
                                                        placeholder="MHK/..."
                                                    />
                                                </div>
                                                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
                                                    <div>
                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Scanned Copy</p>
                                                        <p className="text-xs font-bold text-slate-700">{regForm.reg_AgreementScanUploaded ? "File Archived" : "Pending Upload"}</p>
                                                    </div>
                                                    <div className="relative">
                                                        <input 
                                                            type="file" 
                                                            id="reg_AgreementScanUploaded"
                                                            name="reg_AgreementScanUploaded"
                                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                            ref={fileInputRef}
                                                            onChange={handleFileUpload}
                                                            accept=".pdf,.jpg,.jpeg"
                                                            aria-label="Upload Scanned Agreement"
                                                        />
                                                        <button 
                                                            className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase flex items-center transition-all ${
                                                                regForm.reg_AgreementScanUploaded ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                                            }`}
                                                        >
                                                            {isUploading ? <RefreshCw size={14} className="animate-spin mr-2" /> : <UploadCloud size={14} className="mr-2" />}
                                                            {regForm.reg_AgreementScanUploaded ? "Replace File" : "Upload Scan"}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </WorkflowStep>

                                        {/* Step 7 */}
                                        <WorkflowStep 
                                            number={7} title="Final Handover to Dept" active={!!regForm.reg_AgreementNumber} completed={!!regForm.reg_HandoverDeptDate} date={regForm.reg_HandoverDeptDate}
                                        >
                                            <StepInput id="reg_HandoverDeptDate" label="Handover Date" type="date" value={regForm.reg_HandoverDeptDate} onChange={(e: any) => handleFormChange('reg_HandoverDeptDate', e.target.value)} />
                                        </WorkflowStep>
                                    </div>
                                </div>
                            </div>

                            {/* Sidebar Info */}
                            <div className="xl:col-span-1 space-y-6">
                                {/* Profile Card */}
                                <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm text-center relative group">
                                    <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 text-white ${isRejectedSelected ? 'bg-rose-500' : 'bg-indigo-600'}`}>
                                        <User size={32} />
                                    </div>
                                    <h3 className="text-lg font-black text-slate-800">{selectedBeneficiary.name}</h3>
                                    <div className="flex justify-center items-center gap-2 mt-2">
                                        <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-[9px] font-black uppercase tracking-widest">{selectedBeneficiary.contactNumber}</span>
                                    </div>
                                    
                                    <div className="mt-6 text-left space-y-4 pt-4 border-t border-slate-50">
                                        <div className="flex justify-between items-center">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                                                <UsersIcon size={12} className="mr-1.5"/> Alternate Contacts
                                            </label>
                                            <button onClick={() => setEditingContacts(!editingContacts)} className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors">
                                                <Edit3 size={12} />
                                            </button>
                                        </div>
                                        {/* Contact Edit Logic - Same as before */}
                                        {editingContacts ? (
                                            <div className="space-y-2 animate-in fade-in">
                                                {tempAlternateNumbers.map((num, i) => (
                                                    <input 
                                                        key={i}
                                                        type="text" 
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-bold focus:bg-white outline-none"
                                                        value={num}
                                                        onChange={(e) => {
                                                            const newArr = [...tempAlternateNumbers];
                                                            newArr[i] = e.target.value;
                                                            setTempAlternateNumbers(newArr);
                                                        }}
                                                    />
                                                ))}
                                                <button onClick={handleSaveRegStatus} className="w-full py-2 bg-slate-900 text-white text-[9px] font-black uppercase rounded-lg mt-2">Save Contacts</button>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                {tempAlternateNumbers.filter(n => n && n.trim().length > 0).length > 0 ? (
                                                    tempAlternateNumbers.filter(n => n && n.trim().length > 0).map((num, i) => (
                                                        <div key={i} className="flex items-center text-xs font-bold text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                                            <Phone size={12} className="mr-2 text-indigo-400" /> {num}
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p className="text-[10px] text-slate-400 italic text-center py-2">No alternate contacts added.</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Doc Status */}
                                <div className="bg-slate-900 p-6 rounded-[32px] text-white">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-4">Required Documents</h4>
                                    <div className="space-y-3">
                                        <DocStatusItem label="Payment Challan" status={selectedBeneficiary.challanPrintDate ? 'Complete' : 'Pending'} onClick={() => onViewDoc('Challan', selectedBeneficiary)} />
                                        <DocStatusItem label="Allotment Letter" status={selectedBeneficiary.allotmentPrintDate ? 'Complete' : 'Pending'} onClick={() => onViewDoc('Allotment', selectedBeneficiary)} />
                                        <DocStatusItem label="NOC Issued" status={selectedBeneficiary.nocDate ? 'Complete' : 'Pending'} onClick={() => onViewDoc('NOC', selectedBeneficiary)} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <Scale size={48} className="mb-4 opacity-20" />
                        <p className="text-sm font-bold uppercase tracking-widest">Select a case to view legal dossier</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const StatusCountCard = ({ label, count, active, onClick, className }: any) => (
    <div 
        onClick={onClick}
        className={`p-3 rounded-xl border cursor-pointer transition-all ${className} ${active ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50'}`}
    >
        <p className={`text-[9px] font-black uppercase tracking-widest ${active ? 'text-indigo-200' : 'text-slate-400'}`}>{label}</p>
        <p className="text-lg font-black">{count}</p>
    </div>
);

const DocStatusItem = ({ label, status, onClick }: { label: string, status: string, onClick: () => void }) => (
    <div className="flex justify-between items-center group cursor-pointer" onClick={onClick}>
        <span className="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">{label}</span>
        <span className={`text-[9px] font-black uppercase px-2 py-1 rounded ${status === 'Complete' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
            {status}
        </span>
    </div>
);
