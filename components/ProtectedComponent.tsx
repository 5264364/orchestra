
import React from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { UserRole } from '../types.ts';

interface ProtectedComponentProps {
    allowedRoles: UserRole[];
    children: React.ReactNode;
}

export const ProtectedComponent: React.FC<ProtectedComponentProps> = ({ allowedRoles, children }) => {
    const { currentUser } = useAuth();

    if (!currentUser || !allowedRoles.includes(currentUser.role)) {
        return null;
    }

    return <>{children}</>;
};
