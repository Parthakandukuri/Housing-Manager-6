
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Login } from './components/Login';
import { AdminModule } from './components/AdminModule';
import { LegalModule } from './components/LegalModule';
import { FinancialModule } from './components/FinancialModule';
import { CommunicationsModule } from './components/CommunicationsModule';
import { VisualDashboard } from './components/VisualDashboard';
import { SocietyRegistration } from './components/SocietyRegistration';
import { KeyHandoverDesk } from './components/KeyHandoverDesk';
import { AIAssistant } from './components/AIAssistant';
import { DocumentPreview } from './components/DocumentPreview';
import { BeneficiaryDetailModal } from './components/BeneficiaryDetailModal';
import { Dashboard } from './components/Dashboard';
import { BeneficiaryList } from './components/BeneficiaryList';
import { ErrorBoundary } from './components/ErrorBoundary';

import { dataService } from './services/integration';
import { User, Project, Building, Unit, Beneficiary, SystemConfig, PrintTemplate, AuditLogEntry, DocType, AuditCategory } from './types';
import { APP_ROUTES, hasPermission, getDefaultRoute } from './config/permissions';
import { Layout, LogOut, Loader2, Users, Grid3X3, IndianRupee, MessageCircle, ShieldCheck, Scale, Key, Settings, Wifi } from 'lucide-react';
import { DEFAULT_CONFIG } from './constants';
import { formatINR, formatDate } from './utils';

const MainLayout: React.FC<{ 
  children: React.ReactNode, 
  user: User | null, 
  onLogout: () => void,
  config: SystemConfig,
  isOnline: boolean
}> = ({ children, user, onLogout, config, isOnline }) => {
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace />;

  const NavItem = ({ path, label, icon }: any) => {
    // Exact match for root, startsWith for others to handle sub-routes if any
    const isActive = path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);
    
    if (!hasPermission(user.role, path)) return null;
    return (
      <button 
        onClick={() => navigate(path)}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest whitespace-nowrap ${
          isActive 
            ? 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-200' 
            : 'text-slate-500 hover:text-indigo-600 hover:bg-slate-50'
        }`}
      >
        {icon}
        <span>{label}</span>
      </button>
    );
  };

  return (
    <div 
        className="flex flex-col h-screen bg-slate-50 overflow-hidden transition-all duration-300 ease-in-out"
        style={{ fontFamily: `"${config.branding.fontFamily}", sans-serif` }}
    >
      {/* Top Header Navigation */}
      <header className="h-20 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0 z-50 shadow-sm relative">
        <div className="flex items-center gap-8 overflow-x-auto no-scrollbar h-full">
            {/* Logo Section */}
            <div className="flex items-center gap-4 shrink-0 mr-4 cursor-pointer" onClick={() => navigate('/')}>
                {config.branding.clientLogo ? (
                    <img src={config.branding.clientLogo} className="h-10 w-auto object-contain" alt="Logo"/>
                ) : (
                    <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black">PC</div>
                )}
                <div className="hidden md:block">
                    <h1 className="text-sm font-black text-slate-800 uppercase tracking-tight leading-none">{config.branding.appTitle}</h1>
                    <p className="text-[9px] text-indigo-600 font-bold uppercase tracking-widest mt-0.5">{config.branding.appSubtitle}</p>
                </div>
            </div>

            {/* Navigation Items - Horizontal Scrollable */}
            <nav className="flex items-center gap-1 h-12">
                <NavItem path={APP_ROUTES.DASHBOARD} label="Dashboard" icon={<Layout size={16} />} />
                <NavItem path={APP_ROUTES.BENEFICIARIES} label="Beneficiaries" icon={<Users size={16} />} />
                <NavItem path={APP_ROUTES.VISUALIZER} label="Building Map" icon={<Grid3X3 size={16} />} />
                <NavItem path={APP_ROUTES.FINANCE} label="Finance" icon={<IndianRupee size={16} />} />
                <NavItem path={APP_ROUTES.COMMUNICATIONS} label="Alerts" icon={<MessageCircle size={16} />} />
                <NavItem path={APP_ROUTES.SOCIETY} label="Society Desk" icon={<ShieldCheck size={16} />} />
                <NavItem path={APP_ROUTES.LEGAL} label="Legal" icon={<Scale size={16} />} />
                <NavItem path={APP_ROUTES.HANDOVER} label="Handover" icon={<Key size={16} />} />
                <NavItem path={APP_ROUTES.ADMIN} label="Admin" icon={<Settings size={16} />} />
            </nav>
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-4 ml-4 shrink-0">
            {/* Connection Status Indicator */}
            <div className={`hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${isOnline ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                <Wifi size={12} className={isOnline ? "" : "opacity-50"} />
                {isOnline ? "System Online" : "Reconnecting"}
            </div>

            <div className="hidden md:flex flex-col items-end">
                <span className="text-xs font-black text-slate-800 uppercase">{user.name}</span>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{user.role}</span>
            </div>
            <button 
                onClick={onLogout}
                className="p-2.5 bg-slate-50 text-slate-400 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-all border border-slate-100"
                title="Sign Out"
            >
                <LogOut size={18} />
            </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden relative">
        <ErrorBoundary>
            {children}
        </ErrorBoundary>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  // Lazy initialization to fix refresh flicker/logout
  const [user, setUser] = useState<User | null>(() => {
      try {
          const stored = localStorage.getItem('housing_user');
          return stored ? JSON.parse(stored) : null;
      } catch (e) {
          return null;
      }
  });

  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [templates, setTemplates] = useState<PrintTemplate[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  
  // Selection State
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<string | null>(null);

  // Preview State
  const [previewType, setPreviewType] = useState<DocType | null>(null);
  const [previewData, setPreviewData] = useState<Beneficiary | null>(null);

  // Dynamic Title Hydration
  useEffect(() => {
      if (config.branding?.appTitle) {
          document.title = config.branding.appTitle;
      }
  }, [config.branding?.appTitle]);

  const fetchData = useCallback(async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const [p, b, u, ben, usr, c, t, a] = await Promise.all([
          dataService.getProjects(),
          dataService.getBuildings(),
          dataService.getUnits(),
          dataService.getBeneficiaries(),
          dataService.getUsers(),
          dataService.getConfig(),
          dataService.getTemplates(),
          dataService.getAuditLogs()
        ]);
        
        // Batch updates to minimize re-renders
        setProjects(p || []);
        setBuildings(b || []);
        setUnits(u || []);
        setBeneficiaries(ben || []);
        setUsers(usr || []);
        if(c && Object.keys(c).length > 0) setConfig(c);
        setTemplates(t || []);
        setAuditLogs(a || []);
        
        setIsOnline(true);
      } catch(e) {
        console.error("Data Synchronization Error:", e);
        setIsOnline(false); 
      } finally {
        setLoading(false);
      }
  }, []);

  useEffect(() => {
    // Initial Load
    fetchData();

    // 24/7 Stability: Poll every 5 minutes to keep session active and data fresh
    const interval = setInterval(() => {
        console.debug("System Heartbeat: Refreshing Data...");
        fetchData(true);
    }, 5 * 60 * 1000); // 5 Minutes

    return () => clearInterval(interval);
  }, [fetchData]);

  const handleLogin = (u: User) => {
      localStorage.setItem('housing_user', JSON.stringify(u));
      setUser(u);
      fetchData(); // Refresh data on login
  };

  const handleLogout = () => {
      localStorage.removeItem('housing_user');
      setUser(null);
  };

  const selectedBeneficiary = useMemo(() => 
    beneficiaries.find(b => b.id === selectedBeneficiaryId), 
  [beneficiaries, selectedBeneficiaryId]);

  // Central Audit Logger
  const logSystemAction = async (category: AuditCategory, action: string, details: string) => {
      if (!user) return;
      const entry: AuditLogEntry = {
          id: `LOG-${Date.now()}`,
          timestamp: new Date().toISOString(),
          userId: user.id,
          userName: user.name,
          category,
          action,
          details
      };
      // Optimistically update local state for instant feedback
      setAuditLogs(prev => [entry, ...prev]);
      // Persist to backend
      try {
          await dataService.addAuditLog(entry);
      } catch (e) {
          console.error("Failed to persist audit log", e);
      }
  };

  const handleUpdateBeneficiary = async (updated: Beneficiary) => {
    try {
        const res = await dataService.updateBeneficiary(updated);
        setBeneficiaries(prev => prev.map(b => b.id === res.id ? res : b));
        
        // Log Significant Changes
        const old = beneficiaries.find(b => b.id === updated.id);
        if (old && old.status !== updated.status) {
            logSystemAction('Communication', 'Status Change', `Status changed for ${updated.applicationNumber}: ${old.status} -> ${updated.status}`);
        } else if (old && (old.paidAmount !== updated.paidAmount)) {
            logSystemAction('Financial', 'Record Update', `Financial update for ${updated.applicationNumber}. Paid: ${formatINR(updated.paidAmount)}`);
        }

    } catch(e) {
        console.error("Failed to update beneficiary", e);
        alert("Failed to save changes. Please check network connection.");
    }
  };
  
  const handleUpdateBeneficiariesBulk = async (list: Beneficiary[]) => {
      setBeneficiaries(list);
      logSystemAction('Financial', 'Bulk Update', `Batch processed ${list.length} beneficiary records.`);
      
      // Process in background to avoid blocking UI
      for (const b of list) {
          try {
              if (!beneficiaries.find(ex => ex.id === b.id)) {
                 await dataService.addBeneficiary(b);
              } else {
                 await dataService.updateBeneficiary(b);
              }
          } catch(e) {
              console.warn(`Failed to sync beneficiary ${b.id}`, e);
          }
      }
  };

  const trackPrintAction = async (type: string, b: Beneficiary) => {
    const now = new Date().toISOString();
    let updated = { ...b };
    
    if (type === 'Challan') {
        if (!updated.challanFirstPrintDate) updated.challanFirstPrintDate = now;
        updated.challanPrintDate = now;
        updated.challanPrintCount = (updated.challanPrintCount || 0) + 1;
    } else if (type === 'Allotment') {
        if (!updated.allotmentFirstPrintDate) updated.allotmentFirstPrintDate = now;
        updated.allotmentPrintDate = now;
        updated.allotmentPrintCount = (updated.allotmentPrintCount || 0) + 1;
    } else if (type === 'Possession') {
        if (!updated.possessionFirstPrintDate) updated.possessionFirstPrintDate = now;
        updated.possessionPrintDate = now;
        updated.possessionPrintCount = (updated.possessionPrintCount || 0) + 1;
    } else if (type === 'NOC') {
         if (!updated.nocFirstPrintDate) updated.nocFirstPrintDate = now;
         updated.nocDate = now; 
         updated.nocPrintCount = (updated.nocPrintCount || 0) + 1;
    } else if (type === 'WaterReceipt') {
         if (!updated.waterReceiptFirstPrintDate) updated.waterReceiptFirstPrintDate = now;
         updated.waterReceiptPrintCount = (updated.waterReceiptPrintCount || 0) + 1;
    } else if (type === 'ElecReceipt') {
         if (!updated.elecReceiptFirstPrintDate) updated.elecReceiptFirstPrintDate = now;
         updated.elecReceiptPrintCount = (updated.elecReceiptPrintCount || 0) + 1;
    } else if (type === 'Receipt') {
         if (!updated.receiptFirstPrintDate) updated.receiptFirstPrintDate = now;
         updated.receiptPrintCount = (updated.receiptPrintCount || 0) + 1;
    } else if (type === 'DemandNotice') {
         if (!updated.demandNoticeFirstPrintDate) updated.demandNoticeFirstPrintDate = now;
         updated.demandNoticePrintCount = (updated.demandNoticePrintCount || 0) + 1;
    }

    await handleUpdateBeneficiary(updated);
    logSystemAction('Communication', 'Document Issued', `Generated ${type} for ${b.applicationNumber}`);
    
    setPreviewType(type as DocType);
    setPreviewData(updated);
  };

  // Safe wrapper for user updates to prevent crashes on 500 errors
  const safeUpdateUser = async (u: User) => {
      try {
          await dataService.updateUser(u);
          setUsers(prev => prev.map(usr => usr.id === u.id ? u : usr));
          logSystemAction('Security', 'User Update', `Updated profile/credentials for ${u.username}`);
      } catch (e) {
          console.error("User update failed", e);
      }
  };

  if (loading && !user) {
      return <div className="flex h-screen items-center justify-center bg-slate-900 text-white"><Loader2 className="animate-spin mr-3" /> Initializing System...</div>;
  }

  return (
    <Router>
      <Routes>
        {/* Public Login Route */}
        <Route path="/login" element={
            !user ? (
                <Login 
                    branding={config.branding} 
                    totalUnits={units.length}
                    onLogin={handleLogin}
                    onUpdateUser={safeUpdateUser}
                />
            ) : <Navigate to="/" replace />
        } />
        
        {/* Protected Application Routes */}
        <Route path="/*" element={
           user ? (
             <MainLayout user={user} onLogout={handleLogout} config={config} isOnline={isOnline}>
                <Routes>
                   {/* Dashboard (Root) */}
                   <Route path="/" element={
                      hasPermission(user.role, APP_ROUTES.DASHBOARD) 
                      ? <div className="p-8 h-full overflow-y-auto"><Dashboard beneficiaries={beneficiaries} units={units} projects={projects} buildings={buildings} onSelectBeneficiary={(b) => setSelectedBeneficiaryId(b.id)} /></div>
                      : <div className="p-10 text-center text-slate-400">Access Restricted</div>
                   } />

                   <Route path={APP_ROUTES.BENEFICIARIES} element={
                      hasPermission(user.role, APP_ROUTES.BENEFICIARIES) 
                      ? <BeneficiaryList data={beneficiaries} onSelect={(b) => setSelectedBeneficiaryId(b.id)} projects={projects} buildings={buildings} />
                      : <Navigate to={getDefaultRoute(user.role)} replace />
                   } />
                   
                   <Route path={APP_ROUTES.ADMIN} element={
                      hasPermission(user.role, APP_ROUTES.ADMIN) 
                      ? <div className="p-8 h-full overflow-y-auto"><AdminModule 
                          projects={projects} buildings={buildings} units={units} beneficiaries={beneficiaries}
                          users={users} auditLogs={auditLogs} printTemplates={templates} systemConfig={config}
                          onUpdateProject={async (p) => { await dataService.updateProject(p); setProjects(prev => prev.map(x => x.id === p.id ? p : x)); logSystemAction('Infrastructure', 'Update Project', `Modified project ${p.name}`); }}
                          onAddProject={async (p) => { await dataService.addProject(p); setProjects(prev => [...prev, p]); logSystemAction('Infrastructure', 'Add Project', `Created new project ${p.name}`); }}
                          onDeleteProject={async (id) => { const name = projects.find(p=>p.id===id)?.name; await dataService.deleteProject(id); setProjects(prev => prev.filter(x => x.id !== id)); logSystemAction('Infrastructure', 'Delete Project', `Removed project ${name || id}`); }}
                          onUpdateBuilding={async (b) => { await dataService.updateBuilding(b); setBuildings(prev => prev.map(x => x.id === b.id ? b : x)); logSystemAction('Infrastructure', 'Update Building', `Modified building ${b.name}`); }}
                          onAddBuilding={async (b, newUnits) => { 
                              await dataService.addBuilding(b); 
                              setBuildings(prev => [...prev, b]);
                              for(const u of newUnits) await dataService.addUnit(u);
                              setUnits(prev => [...prev, ...newUnits]);
                              logSystemAction('Infrastructure', 'Add Building', `Added building ${b.name} with ${newUnits.length} units`);
                          }}
                          onDeleteBuilding={async (id) => { const name = buildings.find(b=>b.id===id)?.name; await dataService.deleteBuilding(id); setBuildings(prev => prev.filter(x => x.id !== id)); logSystemAction('Infrastructure', 'Delete Building', `Removed building ${name || id}`); }}
                          onUpdateUnit={async (u) => { await dataService.updateUnit(u); setUnits(prev => prev.map(x => x.id === u.id ? u : x)); logSystemAction('Infrastructure', 'Update Unit', `Updated unit ${u.flatNumber}`); }}
                          onUpdateBeneficiary={handleUpdateBeneficiary}
                          onUpdateBeneficiariesBulk={handleUpdateBeneficiariesBulk}
                          onDeleteBeneficiary={async (id) => { const name = beneficiaries.find(b=>b.id===id)?.name; await dataService.deleteBeneficiary(id); setBeneficiaries(prev => prev.filter(b => b.id !== id)); logSystemAction('Legal', 'Delete Beneficiary', `Permanently removed record for ${name || id}`); }}
                          onUpdateUser={safeUpdateUser}
                          onAddUser={async (u) => { await dataService.addUser(u); setUsers(prev => [...prev, u]); logSystemAction('Security', 'Add User', `Created staff account ${u.username}`); }}
                          onDeleteUser={async (id) => { const username = users.find(u=>u.id===id)?.username; await dataService.deleteUser(id); setUsers(prev => prev.filter(x => x.id !== id)); logSystemAction('Security', 'Delete User', `Removed staff account ${username || id}`); }}
                          onUpdateConfig={async (c) => { await dataService.updateConfig(c); setConfig(c); logSystemAction('Infrastructure', 'Update Config', `Modified system configuration`); }}
                          onUpdateTemplate={async (t) => { await dataService.updateTemplate(t); setTemplates(prev => prev.map(x => x.id === t.id ? t : x)); logSystemAction('Communication', 'Update Template', `Edited template ${t.name}`); }}
                          onResetTemplate={async (id) => { const t = await dataService.resetTemplate(id); setTemplates(prev => prev.map(x => x.id === t.id ? t : x)); logSystemAction('Communication', 'Reset Template', `Reset template ${id} to default`); }}
                        /></div>
                      : <Navigate to={getDefaultRoute(user.role)} replace />
                   } />

                   <Route path={APP_ROUTES.VISUALIZER} element={
                       hasPermission(user.role, APP_ROUTES.VISUALIZER)
                       ? <div className="p-8 h-full overflow-y-auto"><VisualDashboard projects={projects} buildings={buildings} units={units} beneficiaries={beneficiaries} /></div>
                       : <Navigate to={getDefaultRoute(user.role)} replace />
                   } />

                   <Route path={APP_ROUTES.FINANCE} element={
                       hasPermission(user.role, APP_ROUTES.FINANCE)
                       ? <div className="p-8 h-full overflow-y-auto"><FinancialModule beneficiaries={beneficiaries} onUpdateBeneficiaries={handleUpdateBeneficiariesBulk} /></div>
                       : <Navigate to={getDefaultRoute(user.role)} replace />
                   } />

                   <Route path={APP_ROUTES.COMMUNICATIONS} element={
                       hasPermission(user.role, APP_ROUTES.COMMUNICATIONS)
                       ? <div className="p-8 h-full overflow-y-auto"><CommunicationsModule beneficiaries={beneficiaries} printTemplates={templates} projects={projects} auditLogs={auditLogs} onLogCommunication={(log) => logSystemAction('Communication', 'Message Sent', `${log.type} to ${log.recipient}: ${log.content.substring(0, 30)}...`)} /></div>
                       : <Navigate to={getDefaultRoute(user.role)} replace />
                   } />

                   <Route path={APP_ROUTES.LEGAL} element={
                       hasPermission(user.role, APP_ROUTES.LEGAL)
                       ? <div className="p-8 h-full overflow-y-auto"><LegalModule beneficiaries={beneficiaries} systemConfig={config} onUpdate={handleUpdateBeneficiary} onViewDoc={(type, b) => trackPrintAction(type, b)} userRole={user.role} /></div>
                       : <Navigate to={getDefaultRoute(user.role)} replace />
                   } />

                   <Route path={APP_ROUTES.SOCIETY} element={
                       hasPermission(user.role, APP_ROUTES.SOCIETY)
                       ? <div className="p-8 h-full overflow-y-auto"><SocietyRegistration beneficiaries={beneficiaries} projects={projects} systemConfig={config} onUpdate={handleUpdateBeneficiary} /></div>
                       : <Navigate to={getDefaultRoute(user.role)} replace />
                   } />
                   
                   <Route path={APP_ROUTES.HANDOVER} element={
                       hasPermission(user.role, APP_ROUTES.HANDOVER)
                       ? <div className="p-8 h-full overflow-y-auto"><KeyHandoverDesk beneficiaries={beneficiaries} units={units} projects={projects} onUpdate={handleUpdateBeneficiary} onGeneratePossession={(b) => trackPrintAction('Possession', b)} onGenerateKeyHandover={(b) => trackPrintAction('KeyHandover', b)} onGenerateConsent={(b) => trackPrintAction('ConsentForm', b)} userRole={user.role} userName={user.name} /></div>
                       : <Navigate to={getDefaultRoute(user.role)} replace />
                   } />

                   {/* Fallback for unknown internal routes */}
                   <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                
                {/* AI Assistant - Strictly Admin Only */}
                {user.role === 'Admin' && <AIAssistant beneficiaries={beneficiaries} />}

                {previewType && previewData && (
                  <DocumentPreview 
                      type={previewType} 
                      data={previewData} 
                      templates={templates} 
                      projects={projects} 
                      buildings={buildings}
                      onClose={() => { setPreviewType(null); setPreviewData(null); }} 
                  />
                )}

                {selectedBeneficiary && (
                  <BeneficiaryDetailModal
                      beneficiary={selectedBeneficiary}
                      unit={units.find((u) => u.id === selectedBeneficiary.unitId)!}
                      systemConfig={config}
                      projects={projects}
                      buildings={buildings}
                      onClose={() => setSelectedBeneficiaryId(null)}
                      onPrint={(type, data) => trackPrintAction(type, data || selectedBeneficiary)}
                      onUpdate={handleUpdateBeneficiary}
                  />
                )}
             </MainLayout>
           ) : <Navigate to="/login" replace />
        } />
      </Routes>
    </Router>
  );
};

export default App;
