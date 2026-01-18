import { UserRole } from '../types';

export const APP_ROUTES = {
    DASHBOARD: '/',
    BENEFICIARIES: '/beneficiaries',
    VISUALIZER: '/visualizer',
    FINANCE: '/finance',
    COMMUNICATIONS: '/communications',
    SOCIETY: '/society',
    LEGAL: '/legal',
    HANDOVER: '/handover',
    ADMIN: '/admin'
};

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
    'Admin': [
        APP_ROUTES.DASHBOARD,
        APP_ROUTES.BENEFICIARIES,
        APP_ROUTES.VISUALIZER,
        APP_ROUTES.FINANCE,
        APP_ROUTES.COMMUNICATIONS,
        APP_ROUTES.SOCIETY,
        APP_ROUTES.LEGAL,
        APP_ROUTES.HANDOVER,
        APP_ROUTES.ADMIN
    ],
    'Staff': [
        APP_ROUTES.DASHBOARD,
        APP_ROUTES.BENEFICIARIES,
        APP_ROUTES.VISUALIZER,
        APP_ROUTES.FINANCE,
        APP_ROUTES.COMMUNICATIONS,
        APP_ROUTES.SOCIETY,
        APP_ROUTES.LEGAL,
        APP_ROUTES.HANDOVER
    ],
    'Dashboard': [
        APP_ROUTES.DASHBOARD
    ],
    'Key Handover': [
        APP_ROUTES.HANDOVER
    ],
    'Legal': [
        APP_ROUTES.LEGAL
    ]
};

export const hasPermission = (role: UserRole, path: string): boolean => {
    return ROLE_PERMISSIONS[role]?.includes(path) || false;
};

export const getDefaultRoute = (role: UserRole): string => {
    switch (role) {
        case 'Admin':
        case 'Staff':
        case 'Dashboard':
            return APP_ROUTES.DASHBOARD;
        case 'Key Handover':
            return APP_ROUTES.HANDOVER;
        case 'Legal':
            return APP_ROUTES.LEGAL;
        default:
            return APP_ROUTES.DASHBOARD;
    }
};