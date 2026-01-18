

import React, { useState, useMemo } from 'react';
import { Project, Building, Unit, Beneficiary, UnitStatus, BeneficiaryStatus } from '../types';
import { Building2, Info, User, CreditCard, Calendar, ArrowRight, Home, IndianRupee, Clock } from 'lucide-react';
import { formatINR } from '../utils';

interface VisualDashboardProps {
  projects: Project[];
  buildings: Building[];
  units: Unit[];
  beneficiaries: Beneficiary[];
}

export const VisualDashboard: React.FC<VisualDashboardProps> = ({ projects, buildings, units, beneficiaries }) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);

  const activeProject = useMemo(() => projects.find(p => p.id === selectedProjectId), [projects, selectedProjectId]);
  const projectBuildings = useMemo(() => buildings.filter(b => b.projectId === selectedProjectId), [buildings, selectedProjectId]);
  
  const activeBuilding = useMemo(() => selectedBuildingId 
    ? projectBuildings.find(b => b.id === selectedBuildingId)
    : projectBuildings[0], [projectBuildings, selectedBuildingId]);

  const buildingUnits = useMemo(() => units.filter(u => u.buildingId === activeBuilding?.id), [units, activeBuilding]);

  // Group units by floor
  const unitsByFloor = useMemo(() => {
    const group: Record<number, Unit[]> = {};
    buildingUnits.forEach(u => {
        if (!group[u.floor]) group[u.floor] = [];
        group[u.floor].push(u);
    });
    return group;
  }, [buildingUnits]);

  // Sort floors descending
  const sortedFloors = useMemo(() => Object.keys(unitsByFloor)
    .map(Number)
    .sort((a, b) => b - a), [unitsByFloor]);

  const maxFloor = useMemo(() => (sortedFloors.length > 0 ? Math.max(...sortedFloors) : 0), [sortedFloors]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center">
            <Building2 className="mr-2 text-indigo-600" /> Infrastructure Visualizer
          </h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Real-time Inventory Mapping</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <select 
            value={selectedProjectId}
            onChange={(e) => {
                setSelectedProjectId(e.target.value);
                setSelectedBuildingId(null);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
          >
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          
          <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200 overflow-x-auto no-scrollbar max-w-sm md:max-w-md">
            {projectBuildings.map(b => (
              <button
                key={b.id}
                onClick={() => setSelectedBuildingId(b.id)}
                className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase transition-all whitespace-nowrap ${
                  (activeBuilding?.id === b.id) 
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                Bldg {b.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-visible">
        <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h3 className="font-black text-slate-800 uppercase tracking-tight">Building {activeBuilding?.name} Floor Map</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{activeBuilding?.floors} Floors • {buildingUnits.length} Total Units</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <LegendItem color="bg-emerald-500" label="Possession" />
            <LegendItem color="bg-indigo-500" label="Allotted" />
            <LegendItem color="bg-white border-2 border-slate-200" label="Vacant" />
          </div>
        </div>

        {/* Inner container with overflow-y-visible to allow tooltips to show */}
        <div className="p-8 pb-24 overflow-x-auto overflow-y-visible">
          <div className="min-w-[1000px] flex flex-col space-y-4 pt-10">
            {sortedFloors.map(floor => (
              <div key={floor} className="flex items-center group">
                <div className="w-16 flex-shrink-0 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Floor {floor}
                </div>
                <div className="flex-1 flex gap-3">
                  {unitsByFloor[floor].sort((a,b) => a.flatNumber.localeCompare(b.flatNumber)).map(unit => (
                    <UnitCard 
                      key={unit.id} 
                      unit={unit} 
                      showBelow={unit.floor >= maxFloor - 2}
                      beneficiary={beneficiaries.find(b => b.id === unit.beneficiaryId)}
                      project={activeProject}
                      building={activeBuilding}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const UnitCard = ({ unit, beneficiary, showBelow, project, building }: { unit: Unit, showBelow: boolean, beneficiary?: Beneficiary, project?: Project, building?: Building }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  // STYLING LOGIC:
  // 1. Vacant (Default): White bg, Dark Text, distinct border.
  // 2. Allotted (Beneficiary Assigned): Indigo bg, White Text.
  // 3. Possession (Handover Done): Emerald bg, White Text.

  let bgColor = 'bg-white border-slate-300 text-slate-800 shadow-sm'; 
  let flatNumColor = 'text-slate-800';
  let subTextColor = 'text-slate-400';

  if (unit.status === UnitStatus.PossessionGiven) {
      bgColor = 'bg-emerald-500 border-emerald-600 text-white shadow-lg shadow-emerald-100';
      flatNumColor = 'text-white';
      subTextColor = 'text-emerald-100';
  } else if (unit.beneficiaryId) {
      bgColor = 'bg-indigo-500 border-indigo-600 text-white shadow-lg shadow-indigo-100';
      flatNumColor = 'text-white';
      subTextColor = 'text-indigo-100';
  }

  // Financial Calculations
  const baseFlatCost = project?.onlyFlatCost || 0; 
  const totalLiability = building?.totalFlatCostToCollect || 0;
  const waterDep = building?.waterDepositRate || 0;
  const elecDep = building?.electricDepositRate || 0;
  const sharePaid = beneficiary?.sharePaid || 0;
  const pendingFlatCost = Math.max(0, baseFlatCost - sharePaid);

  return (
    <div 
        className="relative" 
        style={{ zIndex: showTooltip ? 1000 : 'auto' }}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
    >
      <div 
        className={`w-40 h-28 rounded-xl border-2 flex flex-col items-center justify-between p-3 transition-all cursor-default relative overflow-hidden group ${bgColor}`}
      >
        {/* Flat Number Header */}
        <div className={`w-full text-center border-b pb-1 mb-1 ${unit.beneficiaryId ? 'border-white/20' : 'border-slate-100'}`}>
            <span className={`text-xl font-black uppercase tracking-tight leading-none block ${flatNumColor}`}>{unit.flatNumber}</span>
        </div>
        
        {beneficiary ? (
          <div className="flex flex-col items-center text-center w-full flex-1 justify-center">
            <span className={`text-[10px] font-bold truncate w-full px-1 ${flatNumColor}`} title={beneficiary.name}>
                {beneficiary.name.split(' ')[0]} {beneficiary.name.split(' ')[1] || ''}
            </span>
            <span className={`text-[9px] font-mono font-black uppercase tracking-tighter mt-1 ${subTextColor}`}>{beneficiary.applicationNumber}</span>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <span className={`text-[10px] font-black uppercase tracking-widest ${subTextColor}`}>VACANT</span>
          </div>
        )}
        
        {/* Decorative corner icon */}
        <div className={`absolute -bottom-1 -right-1 opacity-10 group-hover:scale-125 transition-transform ${!unit.beneficiaryId ? 'text-slate-400' : ''}`}>
            <Home size={32} />
        </div>
      </div>

      {showTooltip && beneficiary && (
        <div className={`absolute left-1/2 -translate-x-1/2 z-[1001] w-80 bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in fade-in zoom-in duration-200 ${
            showBelow ? 'top-full mt-4' : 'bottom-full mb-4'
        }`}>
          <div className="flex items-center space-x-4 mb-5 border-b border-slate-50 pb-4">
            <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 shadow-inner">
                <User size={24} />
            </div>
            <div>
              <p className="text-sm font-black text-slate-800 tracking-tight">{beneficiary.name}</p>
              <p className="text-[9px] text-indigo-500 font-black uppercase tracking-widest mt-0.5">{beneficiary.applicationNumber}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
                <HistoryItem 
                    icon={<Calendar className="w-3.5 h-3.5 text-amber-500" />} 
                    label="Challan" 
                    value={beneficiary.challanPrintDate ? new Date(beneficiary.challanPrintDate).toLocaleDateString() : 'N/A'} 
                />
                <HistoryItem 
                    icon={<Calendar className="w-3.5 h-3.5 text-blue-500" />} 
                    label="Allotment" 
                    value={beneficiary.allotmentPrintDate ? new Date(beneficiary.allotmentPrintDate).toLocaleDateString() : 'N/A'} 
                />
            </div>
            
            <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex justify-between items-end">
                    <p className="text-[9px] font-black text-slate-400 uppercase">Financial Status</p>
                    <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase ${sharePaid >= baseFlatCost ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {baseFlatCost > 0 ? Math.round((sharePaid / baseFlatCost) * 100) : 0}% Flat Collected
                    </span>
                </div>
                <HistoryItem 
                    icon={<IndianRupee className="w-3.5 h-3.5 text-emerald-500" />} 
                    label="Flat Credit" 
                    value={formatINR(sharePaid)} 
                    bold 
                />
                <HistoryItem 
                    icon={<Clock className="w-3.5 h-3.5 text-rose-500" />} 
                    label="Pending Flat Cost" 
                    value={formatINR(pendingFlatCost)} 
                    bold 
                />
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-x-4 gap-y-3">
                <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Water Deposit</p>
                    <p className="text-xs font-bold text-slate-700">{formatINR(waterDep)}</p>
                </div>
                <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Elec. Meter</p>
                    <p className="text-xs font-bold text-slate-700">{formatINR(elecDep)}</p>
                </div>
                <div className="col-span-2 bg-slate-50 p-2 rounded-lg">
                    <p className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1">Total Liability</p>
                    <p className="text-xs font-black text-slate-900">{formatINR(totalLiability)}</p>
                </div>
            </div>
          </div>
          
          <div className={`absolute left-1/2 -translate-x-1/2 border-[10px] border-transparent ${
              showBelow ? 'bottom-full border-b-white' : 'top-full border-t-white'
          }`}></div>
        </div>
      )}
    </div>
  );
};

const HistoryItem = ({ icon, label, value, bold }: { icon: React.ReactNode, label: string, value: string, bold?: boolean }) => (
    <div className="flex justify-between items-center text-[10px]">
        <span className="text-slate-500 flex items-center">
            {icon} <span className="ml-2 font-bold uppercase tracking-tighter">{label}</span>
        </span>
        <span className={`${bold ? 'font-black text-slate-800' : 'font-medium text-slate-600'}`}>{value}</span>
    </div>
);

const LegendItem = ({ color, label }: { color: string, label: string }) => (
    <div className="flex items-center space-x-2">
        <div className={`w-3 h-3 rounded-md ${color} shadow-sm`}></div>
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
    </div>
);