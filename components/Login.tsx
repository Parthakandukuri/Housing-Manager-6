
import React, { useState } from 'react';
import { User, BrandingConfig } from '../types';
import { User as UserIcon, Lock, ArrowRight, Loader2, AlertCircle, ShieldAlert } from 'lucide-react';
import { authService } from '../services/integration';

interface LoginProps {
    branding: BrandingConfig;
    // users prop removed for security
    totalUnits?: number; 
    onLogin: (user: User) => void;
    onUpdateUser?: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ branding, totalUnits, onLogin, onUpdateUser }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            // Delegate entire auth logic to the secure service layer
            const response = await authService.login(username, password);

            if (response.success && response.user) {
                // Fire and forget update (e.g. login stats), but catch errors so login proceeds
                if (onUpdateUser) {
                    try {
                        onUpdateUser(response.user);
                    } catch (updateErr) {
                        console.warn("Background user update failed", updateErr);
                    }
                }
                
                // Small delay for UX transition
                setTimeout(() => onLogin(response.user!), 200);
            } else {
                setError(response.error || 'Login failed');
                setIsLoading(false);
            }
        } catch (err) {
            console.error("Login exception", err);
            setError('System error. Please try again.');
            setIsLoading(false);
        }
    };

    return (
        <div 
            className="flex h-screen bg-[#111827] overflow-hidden relative"
            style={{ fontFamily: `"${branding.fontFamily}", sans-serif` }}
        >
            <style>{`
                :root {
                   --primary-color: ${branding.primaryColor};
                }
                .btn-primary { background-color: var(--primary-color); }
                .text-primary { color: var(--primary-color); }
                .border-primary { border-color: var(--primary-color); }
            `}</style>

            {/* Client Logo - Top Left Corner ONLY */}
            {branding.clientLogo && (
                <div className="absolute top-8 left-8 z-50 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-1000">
                    <img 
                        src={branding.clientLogo} 
                        className="h-60 w-auto object-contain bg-transparent drop-shadow-xl"
                        alt="Client Logo"
                        style={{ filter: 'none' }}
                    />
                </div>
            )}
            
            {/* Left Side: Dynamic Branding Content */}
            <div className="hidden lg:block lg:w-3/5 h-full relative overflow-hidden">
                <img 
                    src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2070&auto=format&fit=crop" 
                    className="absolute inset-0 w-full h-full object-cover grayscale opacity-40 mix-blend-overlay"
                    alt="Housing Infrastructure"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-transparent to-transparent"></div>
                
                <div className="absolute bottom-20 left-20 max-w-xl animate-in slide-in-from-left duration-1000">
                    <div className="mb-6 flex items-center gap-6">
                        {/* TYPOGRAPHY PRESERVED: 7xl, black, uppercase, italic */}
                        <h1 className="text-7xl font-black text-white leading-none tracking-tighter uppercase italic">{branding.loginHeader}</h1>
                    </div>
                    {/* SUBHEADER PRESERVED: slate-400, lg, medium */}
                    <p className="text-slate-400 text-lg font-medium leading-relaxed">{branding.loginSubheader}</p>
                    <div className="mt-12 flex gap-10">
                        <div className="group">
                           {/* DYNAMIC SYNC FIX: Explicitly check undefined to allow '0' to show instead of fallback */}
                           <p className="text-3xl font-black text-primary group-hover:scale-110 transition-transform">
                               {totalUnits !== undefined ? totalUnits.toLocaleString('en-IN') : 'Loading...'}
                           </p>
                           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Managed Units</p>
                        </div>
                        <div className="w-[1px] bg-slate-800 h-10 self-center"></div>
                        <div className="group">
                           <p className="text-3xl font-black text-primary group-hover:scale-110 transition-transform">100%</p>
                           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Audit Compliance</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Side: Authentication Gateway */}
            <div className="w-full lg:w-2/5 flex items-center justify-center p-8 lg:p-16 bg-[#1f2937]/30 backdrop-blur-xl border-l border-white/5 relative">
                <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-700">
                    <div className="mb-12">
                        <div className="flex gap-8 mb-8 border-b border-white/5 pb-4">
                            <button className="text-white text-2xl font-black uppercase tracking-tighter border-b-2 border-primary pb-4 -mb-4.5">Staff Portal</button>
                        </div>
                    </div>

                    <div className="mb-10">
                        <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-[0.4em] mb-1">Authenticated Access Only</h3>
                        <p className="text-white text-xl font-bold tracking-tight">Secure Gateway Login</p>
                    </div>

                    {error && (
                        <div className={`mb-8 p-4 border rounded-2xl flex items-start gap-3 text-xs font-bold uppercase tracking-tight animate-in slide-in-from-top-2 ${error.includes('Blocked') ? 'bg-red-500/10 border-red-500/50 text-red-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'}`}>
                           {error.includes('Blocked') ? <ShieldAlert size={18} className="shrink-0" /> : <AlertCircle size={18} className="shrink-0" />}
                           <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleLoginSubmit} className="space-y-8">
                        <div className="space-y-2 group">
                            <label htmlFor="username" className="text-[9px] font-black text-primary uppercase tracking-widest ml-1">System User ID</label>
                            <div className="relative">
                                <input 
                                    id="username"
                                    name="username"
                                    type="text"
                                    required
                                    autoFocus
                                    placeholder="Enter username"
                                    className="w-full bg-transparent border-b border-white/10 py-4 text-white text-lg font-bold outline-none focus:border-primary transition-colors placeholder:text-slate-600"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    autoComplete="username"
                                />
                                <UserIcon className="absolute right-0 top-4 text-slate-600 group-focus-within:text-primary transition-colors" size={20} />
                            </div>
                        </div>

                        <div className="space-y-2 group">
                            <label htmlFor="password" className="text-[9px] font-black text-primary uppercase tracking-widest ml-1">Secure Password</label>
                            <div className="relative">
                                <input 
                                    id="password"
                                    name="password"
                                    type="password"
                                    required
                                    placeholder="Enter password"
                                    className="w-full bg-transparent border-b border-white/10 py-4 text-white text-lg font-bold outline-none focus:border-primary transition-colors placeholder:text-slate-600 tracking-widest"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                />
                                <Lock className="absolute right-0 top-4 text-slate-600 group-focus-within:text-primary transition-colors" size={20} />
                            </div>
                        </div>

                        <div className="pt-4">
                            <button 
                                type="submit"
                                disabled={isLoading}
                                className="w-full h-16 btn-primary text-white rounded-2xl font-black text-xs uppercase tracking-[0.3em] flex items-center justify-center gap-3 shadow-2xl shadow-slate-900/40 hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Authenticate'}
                                {!isLoading && <ArrowRight size={18} />}
                            </button>
                        </div>
                    </form>
                </div>
                
                <div className="absolute bottom-10 left-0 right-0 px-8 text-center opacity-40">
                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.1em] leading-relaxed whitespace-pre-line">
                        {branding.loginFooter}
                    </p>
                </div>
            </div>
        </div>
    );
};
