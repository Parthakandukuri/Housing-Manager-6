
import React, { useState } from 'react';
import { Beneficiary } from '../types';
import { Sparkles, Send, Brain, Loader2, X, MessageSquare, AlertCircle } from 'lucide-react';

interface AIAssistantProps {
    beneficiaries: Beneficiary[];
}

export const AIAssistant: React.FC<AIAssistantProps> = ({ beneficiaries }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [response, setResponse] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [thinking, setThinking] = useState(false);

    const handleQuery = async (useThinking: boolean = false) => {
        if (!prompt.trim()) return;

        setIsLoading(true);
        setThinking(useThinking);
        setResponse('');

        try {
            // Prepare context (Aggregated stats to avoid payload limits)
            const stats = {
                totalBens: beneficiaries.length,
                pendingPayment: beneficiaries.filter(b => b.paidAmount < b.totalCost).length,
                possessionGiven: beneficiaries.filter(b => b.handoverDate).length,
                totalCollected: beneficiaries.reduce((acc, b) => acc + b.paidAmount, 0)
            };

            const res = await fetch('/api/ai/query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    prompt, 
                    context: stats 
                })
            });

            if (!res.ok) throw new Error("AI Service unavailable");
            
            const data = await res.json();
            setResponse(data.answer);

        } catch (error) {
            console.error(error);
            setResponse('Error: Failed to connect to Gemini intelligence. Please ensure API Key is configured in .env.production.');
        } finally {
            setIsLoading(false);
            setThinking(false);
        }
    };

    return (
        <>
            {/* Floating Toggle */}
            <button 
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 p-4 bg-indigo-600 text-white rounded-2xl shadow-2xl hover:bg-indigo-700 transition-all z-40 group"
            >
                <Sparkles className="w-6 h-6 group-hover:scale-110 transition-transform" />
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
            </button>

            {/* AI Panel */}
            {isOpen && (
                <div className="fixed inset-0 md:inset-auto md:bottom-24 md:right-6 md:w-96 bg-white shadow-2xl rounded-t-3xl md:rounded-3xl border border-slate-200 z-50 flex flex-col max-h-[80vh] animate-in slide-in-from-bottom-5">
                    <div className="p-4 bg-slate-900 text-white flex justify-between items-center rounded-t-3xl md:rounded-t-3xl">
                        <div className="flex items-center">
                            <Brain className="w-5 h-5 mr-2 text-indigo-400" />
                            <h3 className="font-bold text-sm tracking-tight">Project Intelligence Assistant</h3>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-slate-800 rounded-full">
                            <X size={18} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                        {!response && !isLoading && (
                            <div className="text-center py-10 opacity-50">
                                <MessageSquare className="w-10 h-10 mx-auto mb-2 text-slate-400" />
                                <p className="text-xs font-medium text-slate-500 px-6 leading-relaxed">
                                    Ask me to analyze applicant data, identify bottlenecks, or draft notices.
                                </p>
                            </div>
                        )}

                        {isLoading && (
                            <div className="flex flex-col items-center justify-center py-12 space-y-4">
                                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                                <div className="flex flex-col items-center animate-pulse">
                                    <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Processing</p>
                                    <p className="text-[10px] text-slate-400">Consulting Gemini Pro...</p>
                                </div>
                            </div>
                        )}

                        {response && (
                            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-sm text-slate-800 leading-relaxed whitespace-pre-wrap animate-in fade-in zoom-in duration-300">
                                {response}
                            </div>
                        )}
                    </div>

                    <div className="p-4 border-t bg-white rounded-b-3xl">
                        <div className="relative">
                            <textarea 
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="e.g. Draft a strict demand notice for defaulters..."
                                className="w-full border border-slate-200 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none min-h-[100px] bg-slate-50 resize-none transition-all"
                            />
                            <div className="absolute bottom-3 right-3 flex space-x-2">
                                <button 
                                    onClick={() => handleQuery(false)}
                                    title="Send Query"
                                    className="p-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors"
                                >
                                    <Send size={18} />
                                </button>
                            </div>
                        </div>
                        <div className="mt-3 flex items-center text-[9px] text-slate-400 px-2">
                            <AlertCircle size={10} className="mr-1" />
                            AI suggestions should be verified against official scheme policies.
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
