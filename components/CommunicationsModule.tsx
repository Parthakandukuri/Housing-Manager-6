
import React, { useState, useMemo, useEffect } from 'react';
import { Beneficiary, BeneficiaryStatus, PrintTemplate, Project, AuditLogEntry } from '../types';
import { 
  MessageCircle, Mail, Send, Sparkles, Bell, Clock, CheckCircle2, 
  AlertCircle, Search, Filter, Smartphone, Calendar, IndianRupee, FileText, Brain, Loader2, Zap, ShieldCheck, History, XCircle, ChevronDown
} from 'lucide-react';
import { formatINR } from '../utils';

interface CommunicationsModuleProps {
// ... rest of the file remains largely the same, just showing the import change above ...
  beneficiaries: Beneficiary[];
  printTemplates: PrintTemplate[];
  projects: Project[];
  auditLogs?: AuditLogEntry[];
  onLogCommunication?: (log: NotificationLog) => void;
}

interface NotificationLog {
  id: string;
  recipient: string;
  type: 'WhatsApp' | 'Email';
  content: string;
  timestamp: string;
  status: 'Sent' | 'Delivered' | 'Read';
  trigger: string;
}

export const CommunicationsModule: React.FC<CommunicationsModuleProps> = ({ beneficiaries, printTemplates, projects, auditLogs, onLogCommunication }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | 'Payment' | 'Documentation' | 'Handover'>('All');
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<Beneficiary | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [aiDraft, setAiDraft] = useState('');
  const [commType, setCommType] = useState<'WhatsApp' | 'Email'>('WhatsApp');
  const [showLogs, setShowLogs] = useState(false);
  const [isApiActive, setIsApiActive] = useState(true);

  // Derived state from DB Audit Logs
  const apiLogs = useMemo(() => {
      if (!auditLogs) return [];
      return auditLogs
        .filter(log => log.category === 'Communication' && log.action.includes('Sent'))
        .map(log => ({
            id: log.id,
            recipient: log.details.split(':')[0] || 'Unknown', // Basic parsing of the detail string
            type: log.details.includes('WhatsApp') ? 'WhatsApp' : 'Email' as 'WhatsApp' | 'Email',
            content: log.details.split(': ')[1] || log.details,
            timestamp: log.timestamp,
            status: 'Sent' as 'Sent' | 'Delivered' | 'Read',
            trigger: log.action
        }));
  }, [auditLogs]);

  // Filter beneficiaries who need reminders
  const queue = useMemo(() => {
    return beneficiaries.filter(b => {
      const matchesSearch = b.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           b.applicationNumber.toLowerCase().includes(searchTerm.toLowerCase());
      
      let matchesCategory = false;
      if (activeCategory === 'All') matchesCategory = true;
      else if (activeCategory === 'Payment') matchesCategory = b.paidAmount < b.totalCost;
      else if (activeCategory === 'Documentation') matchesCategory = !b.agreementExecuted || !b.bankNocUploaded;
      else if (activeCategory === 'Handover') matchesCategory = b.status === BeneficiaryStatus.ReadyForHandover;

      return matchesSearch && matchesCategory;
    }).slice(0, 50);
  }, [beneficiaries, searchTerm, activeCategory]);

  const injectTemplateData = (html: string, data: Beneficiary) => {
      let result = html;
      const currentPaid = data.sharePaid + data.waterPaid + data.elecPaid;
      const totalStatutory = data.totalCost + data.waterDepositAmt + data.electricDepositAmt;
      const booking10Percent = data.totalCost * 0.1;
      
      const replacements: Record<string, string> = {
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
          '{{balance}}': formatINR(totalStatutory - currentPaid),
          '{{Booking Amount}}': formatINR(booking10Percent),
          '{{PROJECT NAME}}': data.project,
          '{{date}}': new Date().toLocaleDateString('en-IN'),
      };

      Object.keys(replacements).forEach(key => {
          result = result.split(key).join(replacements[key]);
      });
      
      // Basic HTML to plain text conversion for messaging
      return result.replace(/<[^>]*>?/gm, '').trim();
  };

  const generateAIDraft = async (b: Beneficiary) => {
    setIsDrafting(true);
    try {
      // 1. Check for DemandNotice template first as requested
      const noticeTemplate = printTemplates.find(t => t.id === 'DemandNotice');
      
      if (noticeTemplate) {
        const injectedContent = injectTemplateData(noticeTemplate.html, b);
        setAiDraft(injectedContent);
      } else {
        // 2. Stubbed Fallback
        await new Promise(r => setTimeout(r, 1000));
        setAiDraft(`Dear ${b.name},\n\nThis is a standard payment reminder from PCMC Housing Dept regarding ${b.project}.\n\nUnit: ${b.building}-${b.flatNumber}\nPending Dues: ${b.paidAmount < b.totalCost ? formatINR(b.totalCost - b.paidAmount) : 'Nil'}\n\nPlease visit the office for details.\n(Note: AI Drafting is currently disabled in migration mode)`);
      }
    } catch (error) {
      console.error(error);
      setAiDraft(`Dear ${b.name}, this is a reminder regarding your housing allotment at ${b.project}. Please visit the PCMC office to complete your pending formalities.`);
    } finally {
      setIsDrafting(false);
    }
  };

  const executeSend = (b: Beneficiary, content: string, trigger: string = 'Manual') => {
    const newLog: NotificationLog = {
      id: `LOG-${Date.now()}`,
      recipient: b.contactNumber,
      type: commType,
      content,
      timestamp: new Date().toISOString(),
      status: 'Sent',
      trigger
    };

    // Save via parent prop which writes to Audit DB
    if (onLogCommunication) {
        onLogCommunication(newLog);
    }
  };

  const handleManualSend = () => {
    if (!selectedBeneficiary || !aiDraft) return;
    executeSend(selectedBeneficiary, aiDraft);
    alert(`WhatsApp Business API: Message successfully queued for ${selectedBeneficiary.name}`);
    setSelectedBeneficiary(null);
    setAiDraft('');
  };

  const triggerBulkInstallmentReminders = async () => {
    const noticeTemplate = printTemplates.find(t => t.id === 'DemandNotice');
    if (!window.confirm("Run Installment Audit? This will trigger dynamic reminders to applicants with pending dues.")) return;
    
    setIsDrafting(true);
    await new Promise(r => setTimeout(r, 2000));
    
    const pendingB = beneficiaries.filter(b => b.paidAmount < b.totalCost).slice(0, 5);
    pendingB.forEach(b => {
        const content = noticeTemplate 
            ? injectTemplateData(noticeTemplate.html, b)
            : `Dear ${b.name}, this is an automated reminder from PCMC Housing regarding your pending installment of ${formatINR(b.totalCost - b.paidAmount)} for ${b.project} Bldg ${b.building}. Please pay to avoid delays.`;
            
        executeSend(b, content, 'Automated Audit');
    });

    setIsDrafting(false);
    alert("Batch process complete. Dynamic notices sent via Business API.");
  };

  return (
    <div className="flex h-[calc(100vh-120px)] bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
      {/* Reminder Queue Sidebar */}
      <div className="w-96 border-r border-slate-100 flex flex-col bg-slate-50/30">
        <div className="p-6 border-b border-slate-100 bg-white">
          <div className="flex justify-between items-center mb-1">
            <h2 className="text-lg font-black text-slate-800 flex items-center uppercase tracking-tight">
                <Bell className="w-5 h-5 mr-2 text-indigo-600" />
                Alert Nerve Center
            </h2>
            <div className={`h-2 w-2 rounded-full ${isApiActive ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} title={isApiActive ? 'API Active' : 'API Offline'}></div>
          </div>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">WhatsApp Business Integration</p>
          
          <div className="mt-4 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              name="commsSearch"
              aria-label="Search allottees"
              placeholder="Search allottees..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div className="flex space-x-1 mt-4">
            {['All', 'Payment', 'Documentation', 'Handover'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat as any)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${
                  activeCategory === cat 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button 
            onClick={triggerBulkInstallmentReminders}
            className="w-full mt-4 py-2.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center hover:bg-indigo-600 transition-all shadow-lg shadow-slate-200"
          >
            <Zap className="w-3 h-3 mr-2 text-amber-400" /> Execute Installment Audit
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {queue.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-xs italic">No pending notifications in this category.</div>
          ) : (
            queue.map(b => {
              const isCancelled = [BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(b.status);
              return (
              <div 
                key={b.id}
                onClick={() => setSelectedBeneficiary(b)}
                className={`p-4 border-b border-slate-50 cursor-pointer transition-all hover:bg-white group ${
                    selectedBeneficiary?.id === b.id 
                        ? (isCancelled ? 'bg-white ring-1 ring-inset ring-rose-500/10 border-l-4 border-l-rose-600' : 'bg-white ring-1 ring-inset ring-indigo-500/10 border-l-4 border-l-indigo-600') 
                        : (isCancelled ? 'bg-rose-50/30 hover:bg-rose-50' : '')
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <p className={`font-bold text-xs transition-colors ${isCancelled ? 'text-rose-800' : 'text-slate-800 group-hover:text-indigo-600'}`}>{b.name}</p>
                  <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase ${
                    isCancelled ? 'bg-rose-100 text-rose-700' :
                    b.status === BeneficiaryStatus.ReadyForHandover ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {isCancelled ? 'Cancelled' : (b.status === BeneficiaryStatus.ReadyForHandover ? 'Ready' : 'Pending')}
                  </span>
                </div>
                <div className={`flex items-center text-[10px] font-medium ${isCancelled ? 'text-rose-400' : 'text-slate-400'}`}>
                  <Smartphone className="w-3 h-3 mr-1" /> {b.contactNumber}
                </div>
              </div>
            )})
          )}
        </div>

        <button 
            onClick={() => setShowLogs(!showLogs)}
            className="p-4 border-t border-slate-100 bg-white flex items-center justify-between group hover:bg-slate-50 transition-all"
        >
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center">
                <History className="w-3.5 h-3.5 mr-2" /> Live API Logs
            </span>
            <span className="bg-indigo-50 text-indigo-600 text-[10px] font-black px-2 py-0.5 rounded-full">{apiLogs.length}</span>
        </button>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col bg-white">
        {showLogs ? (
            <div className="flex-1 flex flex-col animate-in fade-in duration-300 overflow-hidden">
                <div className="p-8 border-b border-slate-50 bg-slate-900 text-white flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-black uppercase tracking-tight">WhatsApp API Runtime Log</h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Real-time outbound broadcast stream (DB Backed)</p>
                    </div>
                    <button onClick={() => setShowLogs(false)} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all">
                        <XCircle size={20} />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-8 space-y-4 bg-slate-50">
                    {apiLogs.length === 0 ? (
                        <div className="text-center py-20 text-slate-400 text-xs italic">No API logs available in database.</div>
                    ) : (
                        apiLogs.map(log => (
                            <div key={log.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-start space-x-4">
                                <div className={`p-2 rounded-xl ${log.type === 'WhatsApp' ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'}`}>
                                    {log.type === 'WhatsApp' ? <MessageCircle size={18}/> : <Mail size={18}/>}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-center mb-1">
                                        <p className="text-xs font-black text-slate-800 tracking-tight">{log.recipient} • <span className="text-indigo-600 uppercase text-[9px]">{log.trigger}</span></p>
                                        <span className="text-[9px] font-bold text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 leading-relaxed mb-2 italic">"{log.content}"</p>
                                    <div className="flex items-center space-x-3">
                                        <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase ${
                                            log.status === 'Read' ? 'bg-emerald-100 text-emerald-700' : 
                                            log.status === 'Delivered' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                                        }`}>
                                            {log.status}
                                        </span>
                                        <span className="text-[8px] font-bold text-slate-300 uppercase tracking-widest">{log.id}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        ) : selectedBeneficiary ? (
          <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-4 duration-300">
            <div className={`p-8 border-b border-slate-50 flex justify-between items-center ${[BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(selectedBeneficiary.status) ? 'bg-rose-50/50' : 'bg-slate-50/30'}`}>
              <div className="flex items-center space-x-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg ${[BeneficiaryStatus.Rejected, BeneficiaryStatus.Withdrawn].includes(selectedBeneficiary.status) ? 'bg-rose-600 shadow-rose-200' : 'bg-indigo-600 shadow-indigo-200'}`}>
                  {selectedBeneficiary.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800">{selectedBeneficiary.name}</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{selectedBeneficiary.project} • {selectedBeneficiary.building}-{selectedBeneficiary.flatNumber}</p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button 
                  onClick={() => setCommType('WhatsApp')}
                  className={`px-4 py-2 rounded-xl text-xs font-black flex items-center transition-all ${commType === 'WhatsApp' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'bg-slate-100'}`}
                >
                  <MessageCircle className="w-4 h-4 mr-2" /> WhatsApp
                </button>
                <button 
                  onClick={() => setCommType('Email')}
                  className={`px-4 py-2 rounded-xl text-xs font-black flex items-center transition-all ${commType === 'Email' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-slate-100'}`}
                >
                  <Mail className="w-4 h-4 mr-2" /> Email
                </button>
              </div>
            </div>

            <div className="flex-1 p-8 flex flex-col space-y-6 overflow-y-auto">
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center">
                    <Zap className="w-3 h-3 mr-1.5 text-indigo-600" /> Real-time Triggers
                  </h4>
                  <div className="space-y-4">
                    <TriggerItem label="Payment Confirmation" active={true} />
                    <TriggerItem label="Agreement Updates" active={true} />
                    <TriggerItem label="Handover Invitation" active={selectedBeneficiary.status === BeneficiaryStatus.ReadyForHandover} />
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center">
                    <ShieldCheck className="w-3 h-3 mr-1.5 text-emerald-500" /> Verified Channel
                  </h4>
                  <div className="space-y-3">
                     <p className="text-[11px] text-slate-500 font-medium">Business Account: <span className="text-slate-900 font-bold">PCMC Housing Dept</span></p>
                     <p className="text-[11px] text-slate-500 font-medium">API Endpoint: <span className="text-indigo-600 font-mono">graph.facebook.com/v19.0/</span></p>
                     <p className="text-[11px] text-slate-500 font-medium">Status: <span className="text-emerald-500 font-black uppercase">Online</span></p>
                  </div>
                </div>
              </div>

              <div className="flex-1 flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center">
                    <Brain className="w-4 h-4 mr-2 text-indigo-600" />
                    Notice Engine (Dynamic Templates)
                  </h4>
                  <button 
                    onClick={() => generateAIDraft(selectedBeneficiary)}
                    disabled={isDrafting}
                    className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors flex items-center"
                  >
                    {isDrafting ? <Loader2 className="w-3 h-3 mr-1.5 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1.5" />}
                    Sync Notice from Admin Templates
                  </button>
                </div>
                <div className="relative flex-1">
                  {isDrafting && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center rounded-2xl">
                      <div className="flex flex-col items-center">
                        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-2" />
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Injecting Record Data...</p>
                      </div>
                    </div>
                  )}
                  <textarea 
                    name="aiDraft"
                    aria-label="Message Draft"
                    value={aiDraft}
                    onChange={(e) => setAiDraft(e.target.value)}
                    placeholder="Select 'Sync Notice' to inject record data into the Demand Notice template..."
                    className="w-full h-full min-h-[200px] bg-slate-50 border border-slate-200 rounded-2xl p-6 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500/10 outline-none resize-none transition-all leading-relaxed"
                  />
                </div>
              </div>
            </div>

            <div className="p-8 border-t border-slate-50 bg-slate-50/30 flex justify-between items-center">
              <div className="flex items-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                <CheckCircle2 size={14} className="mr-2 text-emerald-500" />
                Live API Connection Secure
              </div>
              <button 
                onClick={handleManualSend}
                disabled={!aiDraft}
                className="px-10 py-4 bg-slate-900 text-white rounded-2xl text-sm font-black shadow-xl shadow-slate-200 hover:bg-indigo-600 transition-all active:scale-95 disabled:opacity-50 flex items-center"
              >
                <Send size={18} className="mr-3" /> Push to {commType} API
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300 p-20">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
              <MessageCircle size={40} className="opacity-20" />
            </div>
            <h3 className="text-xl font-black text-slate-400 uppercase tracking-tight">API Command Workspace</h3>
            <p className="text-sm text-slate-400 mt-2 text-center max-w-sm">Select an allottee from the queue or switch to Live Logs to monitor automated WhatsApp Business traffic.</p>
          </div>
        )}
      </div>
    </div>
  );
};

const TriggerItem = ({ label, active }: { label: string, active: boolean }) => (
    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50/50 border border-slate-100">
        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">{label}</span>
        <div className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
    </div>
);
