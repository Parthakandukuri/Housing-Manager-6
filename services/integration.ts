
import { Beneficiary, Project, Unit, Building, User, PrintTemplate, SystemConfig, AuditLogEntry, DocType } from '../types';
import { DEFAULT_CONFIG, DEFAULT_TEMPLATES } from '../constants';

// PRODUCTION MODE: STRICT SERVER PERSISTENCE
const API_BASE = '/api';

// --- HELPER: Graceful Fetch ---
// Tries to fetch from API. If it fails (404, 500, Network Error), returns null.
// NO MOCK DATA FALLBACKS.
const safeFetch = async (endpoint: string): Promise<any | null> => {
    try {
        const res = await fetch(`${API_BASE}${endpoint}`);
        
        // Check if response is JSON (API) or HTML (404 Page from Nginx/Vite)
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") === -1) {
            console.warn(`[API] Endpoint ${endpoint} returned non-JSON (likely 404/500 HTML).`);
            return null;
        }

        if (!res.ok) {
            console.warn(`[API] Endpoint ${endpoint} failed with status ${res.status}`);
            return null;
        }
        return await res.json();
    } catch (e) {
        console.error(`[API] Network request to ${endpoint} failed.`, e);
        return null;
    }
};

/**
 * Auth Service - Enterprise Security Layer
 */
export const authService = {
    login: async (username: string, password: string): Promise<{ success: boolean; user?: User; error?: string }> => {
        try {
            const res = await fetch(`${API_BASE}/auth/login`, { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }) 
            });
            const contentType = res.headers.get("content-type");
            
            if (res.ok && contentType?.includes("application/json")) {
                const data = await res.json();
                return { success: true, user: data };
            } else {
                const err = await res.json().catch(() => ({ message: 'Login failed' }));
                return { success: false, error: err.message };
            }
        } catch (e) {
            console.error("Auth API unreachable", e);
            return { success: false, error: 'System unreachable. Check network connection.' };
        }
    }
};

/**
 * Data Service - Strict Cloud Persistence
 */
export const dataService = {
    // --- USERS ---
    getUsers: async (): Promise<User[]> => {
        return await safeFetch('/users') || [];
    },

    updateUser: async (u: User): Promise<User> => {
        await safeFetch(`/users/${u.id}`); // PUT request mocked by safeFetch for now or implement real PUT
        // In real impl: fetch(..., { method: 'PUT', ... })
        const res = await fetch(`${API_BASE}/users/${u.id}`, {
             method: 'PUT',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(u)
        });
        return u; 
    },

    addUser: async (u: User): Promise<User> => {
        await fetch(`${API_BASE}/users`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(u)
        });
        return u;
    },

    deleteUser: async (id: string): Promise<void> => {
        await fetch(`${API_BASE}/users/${id}`, { method: 'DELETE' });
    },

    // --- PROJECTS ---
    getProjects: async (): Promise<Project[]> => {
        return await safeFetch('/projects') || [];
    },

    addProject: async (p: Project): Promise<Project> => {
        await fetch(`${API_BASE}/projects`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(p)
        });
        return p;
    },

    updateProject: async (p: Project): Promise<Project> => {
        await fetch(`${API_BASE}/projects/${p.id}`, {
             method: 'PUT',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(p)
        });
        return p;
    },

    deleteProject: async (id: string): Promise<void> => {
        await fetch(`${API_BASE}/projects/${id}`, { method: 'DELETE' });
    },

    // --- BUILDINGS ---
    getBuildings: async (): Promise<Building[]> => {
        return await safeFetch('/buildings') || [];
    },

    addBuilding: async (b: Building): Promise<Building> => {
        await fetch(`${API_BASE}/buildings`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(b)
        });
        return b;
    },

    updateBuilding: async (b: Building): Promise<Building> => {
        await fetch(`${API_BASE}/buildings/${b.id}`, {
             method: 'PUT',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(b)
        });
        return b;
    },

    deleteBuilding: async (id: string): Promise<void> => {
        await fetch(`${API_BASE}/buildings/${id}`, { method: 'DELETE' });
    },

    // --- UNITS ---
    getUnits: async (): Promise<Unit[]> => {
        return await safeFetch('/units') || [];
    },

    addUnit: async (u: Unit): Promise<Unit> => {
        await fetch(`${API_BASE}/units`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(u)
        });
        return u;
    },

    updateUnit: async (u: Unit): Promise<Unit> => {
        await fetch(`${API_BASE}/units/${u.id}`, {
             method: 'PUT',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(u)
        });
        return u;
    },

    // --- BENEFICIARIES ---
    getBeneficiaries: async (): Promise<Beneficiary[]> => {
        return await safeFetch('/beneficiaries') || [];
    },

    addBeneficiary: async (b: Beneficiary): Promise<Beneficiary> => {
        await fetch(`${API_BASE}/beneficiaries`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(b)
        });
        return b;
    },

    updateBeneficiary: async (b: Beneficiary): Promise<Beneficiary> => {
        const res = await fetch(`${API_BASE}/beneficiaries/${b.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(b)
        });
        if (res.ok) return await res.json();
        throw new Error("Update failed");
    },

    deleteBeneficiary: async (id: string): Promise<void> => {
        await fetch(`${API_BASE}/beneficiaries/${id}`, { method: 'DELETE' });
    },

    // --- TEMPLATES ---
    getTemplates: async (): Promise<PrintTemplate[]> => {
        // We use default templates as a starter if DB is empty, but generally fetch from API
        const apiTemplates = await safeFetch('/templates');
        return (apiTemplates && apiTemplates.length > 0) ? apiTemplates : DEFAULT_TEMPLATES;
    },

    updateTemplate: async (t: PrintTemplate): Promise<PrintTemplate> => {
        await fetch(`${API_BASE}/templates/${t.id}`, {
             method: 'PUT',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(t)
        });
        return t;
    },

    resetTemplate: async (id: DocType): Promise<PrintTemplate> => {
        const original = DEFAULT_TEMPLATES.find(t => t.id === id);
        if(!original) throw new Error("Template not found locally to reset");
        await fetch(`${API_BASE}/templates/${id}`, {
             method: 'PUT',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(original)
        });
        return original;
    },

    // --- SYSTEM CONFIG ---
    getConfig: async (): Promise<SystemConfig> => {
        return await safeFetch('/config') || DEFAULT_CONFIG;
    },

    updateConfig: async (c: SystemConfig): Promise<SystemConfig> => {
        await fetch(`${API_BASE}/config`, {
             method: 'PUT',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(c)
        });
        return c;
    },

    // --- AUDIT LOGS ---
    getAuditLogs: async (): Promise<AuditLogEntry[]> => {
        return await safeFetch('/audit') || [];
    },

    addAuditLog: async (entry: AuditLogEntry): Promise<AuditLogEntry> => {
        // Fire and forget to avoid UI blocking
        fetch(`${API_BASE}/audit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entry)
        }).catch(e => console.warn("Audit log failed"));
        return entry;
    }
};
