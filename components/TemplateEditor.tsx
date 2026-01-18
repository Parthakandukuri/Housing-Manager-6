
import React, { useState, useEffect, useMemo } from 'react';
import { PrintTemplate, DocType } from '../types';
import { Save, Code, Eye, RefreshCw, FileText, Layout, Info, Printer, AlertTriangle, Loader2 } from 'lucide-react';
import { formatINR } from '../utils';

interface TemplateEditorProps {
  templates: PrintTemplate[];
  onUpdateTemplate: (template: PrintTemplate) => void;
  onResetTemplate: (id: DocType) => void;
}

export const TemplateEditor: React.FC<TemplateEditorProps> = ({ templates, onUpdateTemplate, onResetTemplate }) => {
  const [selectedId, setSelectedId] = useState<DocType>('Challan');
  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'preview'>('html');
  const [localTemplate, setLocalTemplate] = useState<PrintTemplate | null>(null);

  // Sync effect to handle loading and switching
  useEffect(() => {
    if (templates && templates.length > 0) {
        const found = templates.find(t => t.id === selectedId);
        if (found) {
            setLocalTemplate(prev => (prev?.id === found.id ? prev : { ...found }));
        } else {
            // Auto-select first if current selection is invalid
            const first = templates[0];
            setSelectedId(first.id as DocType);
            setLocalTemplate({ ...first });
        }
    } else {
        setLocalTemplate(null);
    }
  }, [selectedId, templates]);

  // Comprehensive Placeholders List mapped to data structure
  const placeholders = [
    { category: "Identity & Contact", items: [
        { key: '{{name}}', label: 'Beneficiary Name' },
        { key: '{{app_no}}', label: 'Application Number' },
        { key: '{{contact}}', label: 'Contact Number' },
        { key: '{{address}}', label: 'Correspondence Address' },
        { key: '{{virtual_acc}}', label: 'Virtual Account ID (VID)' },
    ]},
    { category: "Property Details", items: [
        { key: '{{project}}', label: 'Project Name' },
        { key: '{{building}}', label: 'Building / Wing' },
        { key: '{{flat}}', label: 'Flat Number' },
        { key: '{{floor}}', label: 'Floor Number' },
        { key: '{{carpet_area}}', label: 'Carpet Area (sq.m)' },
    ]},
    { category: "Financials", items: [
        { key: '{{total_cost}}', label: 'Total Unit Cost' },
        { key: '{{paid_amt}}', label: 'Total Amount Paid' },
        { key: '{{paid_amt_words}}', label: 'Amount Paid (In Words)' },
        { key: '{{balance}}', label: 'Pending Balance' },
        { key: '{{water_dep}}', label: 'Water Deposit Amt' },
        { key: '{{elec_dep}}', label: 'Electric Deposit Amt' },
        { key: '{{society_dep}}', label: 'Society Deposit Amt' },
        { key: '{{Booking Amount}}', label: 'Booking Amount (10%)' },
        { key: '{{penalty}}', label: 'Penalty / Interest' },
    ]},
    { category: "Bank Loan Info", items: [
        { key: '{{bank_name}}', label: 'Bank Name' },
        { key: '{{bank_branch}}', label: 'Branch Name' },
        { key: '{{loan_acc}}', label: 'Loan Account No' },
        { key: '{{loan_amt}}', label: 'Sanctioned Loan Amount' },
        { key: '{{roi}}', label: 'Interest Rate %' },
        { key: '{{tenure}}', label: 'Tenure (Years)' },
        { key: '{{emi}}', label: 'EMI Amount' },
        { key: '{{loan_type}}', label: 'Loan Type (Home/Mortgage)' },
    ]},
    { category: "Legal & Handover", items: [
        { key: '{{reg_no}}', label: 'Agreement Reg No' },
        { key: '{{reg_date}}', label: 'Registration Date' },
        { key: '{{handover_date}}', label: 'Possession Date' },
        { key: '{{handover_staff}}', label: 'Handover Staff Name' },
    ]},
    { category: "System Variables", items: [
        { key: '{{date}}', label: 'Current Date (DD/MM/YYYY)' },
        { key: '{{timestamp}}', label: 'Print Timestamp' },
        { key: '{{logo}}', label: 'PCMC/App Logo' },
        { key: '{{project_logo}}', label: 'Project Specific Logo' },
        { key: '{{txn_table}}', label: 'Auto Transaction Table' },
        { key: '{{txn_rows}}', label: 'Transaction Rows (TR)' },
    ]}
  ];

  // Robust Mock Data for Preview
  const PREVIEW_DATA = useMemo(() => ({
      name: "Rajesh Kumar Sharma",
      app_no: "PMAY-2024-8899",
      contact: "98765 43210",
      address: "Flat 402, Sai Paradise, Pimpri, Pune - 411018",
      virtual_acc: "PCMC99887766",
      project: "PCMC Future City Phase 1",
      building: "A",
      flat: "402",
      floor: "4",
      carpet_area: "32.50",
      total_cost: formatINR(1500000),
      paid_amt: formatINR(500000),
      paid_amt_words: "Five Lakh Rupees Only",
      balance: formatINR(1000000),
      water_dep: formatINR(5000),
      elec_dep: formatINR(2500),
      society_dep: formatINR(10000),
      booking_amt: formatINR(150000),
      penalty: formatINR(0),
      bank_name: "State Bank of India",
      bank_branch: "Pimpri Chinchwad Branch",
      loan_acc: "SBI000998877",
      loan_amt: formatINR(1000000),
      roi: "8.5",
      tenure: "20",
      emi: formatINR(9500),
      loan_type: "Home Loan",
      reg_no: "HAV/2024/9988",
      reg_date: "15/01/2024",
      handover_date: new Date().toLocaleDateString('en-IN'),
      handover_staff: "Officer A. Patil",
      date: new Date().toLocaleDateString('en-IN'),
      timestamp: new Date().toLocaleString('en-IN'),
      logo: localTemplate?.logoUrl ? `<img src="${localTemplate.logoUrl}" style="max-height:80px;"/>` : '[LOGO]',
      project_logo: localTemplate?.logoUrl ? `<img src="${localTemplate.logoUrl}" style="max-height:80px;"/>` : '[PROJ LOGO]',
      // Mock Table Structure for Preview
      txn_table: `<table style="width:100%; border:1px solid #ddd; border-collapse:collapse; font-size:12px;">
        <tr style="background:#f5f5f5;">
            <th style="border:1px solid #ddd; padding:8px;">Date</th>
            <th style="border:1px solid #ddd; padding:8px;">Ref No</th>
            <th style="border:1px solid #ddd; padding:8px;">Amount</th>
        </tr>
        <tr>
            <td style="border:1px solid #ddd; padding:8px;">01/01/2024</td>
            <td style="border:1px solid #ddd; padding:8px;">UTR887766</td>
            <td style="border:1px solid #ddd; padding:8px; text-align:right;">${formatINR(100000)}</td>
        </tr>
        <tr>
            <td style="border:1px solid #ddd; padding:8px;">15/01/2024</td>
            <td style="border:1px solid #ddd; padding:8px;">UTR990011</td>
            <td style="border:1px solid #ddd; padding:8px; text-align:right;">${formatINR(400000)}</td>
        </tr>
      </table>`,
      txn_rows: `<tr><td style="border:1px solid #000; padding:5px;">01/01/2024</td><td style="border:1px solid #000; padding:5px; text-align:right;">${formatINR(100000)}</td><td style="border:1px solid #000; padding:5px;">UTR123456</td></tr>`,
      txn_count: '2'
  }), [localTemplate]);

  const generatePreview = () => {
      if (!localTemplate) return '';
      let html = localTemplate.html;
      
      // Inject Mock Data
      const replacements: Record<string, string> = {
          '{{name}}': PREVIEW_DATA.name,
          '{{app_no}}': PREVIEW_DATA.app_no,
          '{{contact}}': PREVIEW_DATA.contact,
          '{{address}}': PREVIEW_DATA.address,
          '{{virtual_acc}}': PREVIEW_DATA.virtual_acc,
          '{{project}}': PREVIEW_DATA.project,
          '{{building}}': PREVIEW_DATA.building,
          '{{flat}}': PREVIEW_DATA.flat,
          '{{floor}}': PREVIEW_DATA.floor,
          '{{carpet_area}}': PREVIEW_DATA.carpet_area,
          '{{total_cost}}': PREVIEW_DATA.total_cost,
          '{{paid_amt}}': PREVIEW_DATA.paid_amt,
          '{{paid_amt_words}}': PREVIEW_DATA.paid_amt_words,
          '{{balance}}': PREVIEW_DATA.balance,
          '{{water_dep}}': PREVIEW_DATA.water_dep,
          '{{elec_dep}}': PREVIEW_DATA.elec_dep,
          '{{society_dep}}': PREVIEW_DATA.society_dep,
          '{{Booking Amount}}': PREVIEW_DATA.booking_amt,
          '{{penalty}}': PREVIEW_DATA.penalty,
          '{{PROJECT NAME}}': PREVIEW_DATA.project,
          '{{bank_name}}': PREVIEW_DATA.bank_name,
          '{{BANK_NAME}}': PREVIEW_DATA.bank_name,
          '{{bank_branch}}': PREVIEW_DATA.bank_branch,
          '{{loan_acc}}': PREVIEW_DATA.loan_acc,
          '{{loan_amt}}': PREVIEW_DATA.loan_amt,
          '{{roi}}': PREVIEW_DATA.roi,
          '{{tenure}}': PREVIEW_DATA.tenure,
          '{{emi}}': PREVIEW_DATA.emi,
          '{{loan_type}}': PREVIEW_DATA.loan_type,
          '{{reg_no}}': PREVIEW_DATA.reg_no,
          '{{reg_date}}': PREVIEW_DATA.reg_date,
          '{{handover_date}}': PREVIEW_DATA.handover_date,
          '{{handover_staff}}': PREVIEW_DATA.handover_staff,
          '{{date}}': PREVIEW_DATA.date,
          '{{timestamp}}': PREVIEW_DATA.timestamp,
          '{{logo}}': PREVIEW_DATA.logo,
          '{{project_logo}}': PREVIEW_DATA.project_logo,
          '{{txn_table}}': PREVIEW_DATA.txn_table,
          '{{txn_rows}}': PREVIEW_DATA.txn_rows,
          '{{txn_count}}': PREVIEW_DATA.txn_count
      };

      // Replace all keys
      Object.keys(replacements).forEach(key => {
          // Replace globally
          html = html.split(key).join(replacements[key]);
      });

      return `
        <style>${localTemplate.css}</style>
        <div class="preview-container" style="background:white; min-height:100%;">${html}</div>
      `;
  };

  const handleSave = () => {
    if (localTemplate) {
      onUpdateTemplate(localTemplate);
      alert('Template saved successfully!');
    }
  };

  if (!localTemplate) {
      return (
        <div className="flex flex-col items-center justify-center h-full space-y-4 bg-white/50 rounded-3xl p-10">
            {templates && templates.length > 0 ? (
                <div className="flex flex-col items-center justify-center">
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                    <h3 className="text-lg font-black text-slate-700 uppercase tracking-tight">Initializing Editor</h3>
                    <p className="text-sm text-slate-500 font-medium mt-1">Loading template resources...</p>
                </div>
            ) : (
                <div className="p-8 bg-amber-50 rounded-[32px] border border-amber-100 text-amber-800 text-center flex flex-col items-center max-w-md">
                    <AlertTriangle className="w-12 h-12 mb-4 text-amber-600 opacity-80" />
                    <h3 className="text-lg font-black uppercase tracking-tight mb-2">Templates Unavailable</h3>
                    <p className="text-xs font-medium leading-relaxed opacity-80">
                        The system could not load the print templates. This might be due to a network interruption or configuration issue.
                    </p>
                    <button onClick={() => window.location.reload()} className="mt-6 px-6 py-2 bg-amber-200 text-amber-900 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-amber-300 transition-all">
                        Reload System
                    </button>
                </div>
            )}
        </div>
      );
  }

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <Layout size={20} />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Print Template Engine</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Multi-lingual Document Designer</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <select 
            value={selectedId} 
            onChange={(e) => setSelectedId(e.target.value as DocType)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button onClick={handleSave} className="flex items-center px-6 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
            <Save size={14} className="mr-2" /> Save Changes
          </button>
          <button onClick={() => onResetTemplate(selectedId)} className="p-2 text-slate-400 hover:text-rose-500 transition-all" title="Reset to Default">
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 overflow-hidden">
        {/* Placeholder Sidebar */}
        <div className="lg:col-span-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
          <div className="bg-slate-900 p-6 rounded-[32px] text-white">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-4 flex items-center">
              <Info size={12} className="mr-2" /> Data Placeholders
            </h4>
            
            <div className="space-y-6">
                {placeholders.map((group, idx) => (
                    <div key={idx}>
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2 border-b border-white/10 pb-1">{group.category}</p>
                        <div className="space-y-1">
                            {group.items.map(p => (
                                <div key={p.key} className="flex justify-between items-center bg-white/5 p-2 rounded-lg border border-white/5 hover:bg-white/10 cursor-pointer group transition-all" title="Click to copy" onClick={() => navigator.clipboard.writeText(p.key)}>
                                    <span className="text-[10px] font-mono text-indigo-300 group-hover:text-white transition-colors">{p.key}</span>
                                    <span className="text-[8px] text-slate-400 font-medium truncate ml-2 max-w-[80px] text-right">{p.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
            <p className="mt-4 text-[9px] text-slate-500 italic leading-relaxed text-center">
              Click any tag to copy to clipboard.
            </p>
          </div>

          <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Logo Config</h4>
            <input 
              type="text" 
              placeholder="Logo URL (optional)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-[11px] font-medium outline-none focus:ring-2 focus:ring-indigo-500/20"
              value={localTemplate.logoUrl || ''}
              onChange={(e) => setLocalTemplate({...localTemplate, logoUrl: e.target.value})}
            />
          </div>
        </div>

        {/* Editor Area */}
        <div className="lg:col-span-3 bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden flex flex-col">
          <div className="flex border-b border-slate-100 bg-slate-50/50">
            <button 
              onClick={() => setActiveTab('html')}
              className={`flex-1 py-4 text-xs font-black uppercase tracking-widest flex items-center justify-center transition-all ${activeTab === 'html' ? 'bg-white text-indigo-600 border-b-2 border-indigo-600 shadow-sm' : 'text-slate-400 hover:bg-slate-100'}`}
            >
              <Code size={14} className="mr-2" /> HTML Markup
            </button>
            <button 
              onClick={() => setActiveTab('css')}
              className={`flex-1 py-4 text-xs font-black uppercase tracking-widest flex items-center justify-center transition-all ${activeTab === 'css' ? 'bg-white text-indigo-600 border-b-2 border-indigo-600 shadow-sm' : 'text-slate-400 hover:bg-slate-100'}`}
            >
              <FileText size={14} className="mr-2" /> CSS Styles
            </button>
            <button 
              onClick={() => setActiveTab('preview')}
              className={`flex-1 py-4 text-xs font-black uppercase tracking-widest flex items-center justify-center transition-all ${activeTab === 'preview' ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-indigo-600 hover:bg-slate-100'}`}
            >
              <Eye size={14} className="mr-2" /> Live Preview
            </button>
          </div>
          
          <div className="flex-1 p-0 relative overflow-hidden">
            {activeTab === 'html' && (
              <textarea 
                className="w-full h-full font-mono text-xs p-6 bg-slate-900 text-indigo-200 resize-none outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all leading-relaxed"
                value={localTemplate.html}
                onChange={(e) => setLocalTemplate({...localTemplate, html: e.target.value})}
                spellCheck={false}
              />
            )}
            
            {activeTab === 'css' && (
              <textarea 
                className="w-full h-full font-mono text-xs p-6 bg-slate-800 text-emerald-200 resize-none outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all leading-relaxed"
                value={localTemplate.css}
                onChange={(e) => setLocalTemplate({...localTemplate, css: e.target.value})}
                spellCheck={false}
              />
            )}

            {activeTab === 'preview' && (
                <div className="w-full h-full bg-slate-100 overflow-y-auto p-8 flex justify-center">
                    <div className="bg-white shadow-2xl transition-all duration-300 origin-top transform scale-90 md:scale-100 print-preview-page" style={{ width: '210mm', minHeight: '297mm', padding: '0mm' }}>
                        <div 
                            className="preview-content w-full h-full"
                            dangerouslySetInnerHTML={{ __html: generatePreview() }}
                        />
                    </div>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
