import { Navigate, Outlet } from 'react-router-dom';

function readStoredUser() {
    try {
        return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
        return null;
    }
}

function ProtectedRoute({ allowedRole }) {
    const user = readStoredUser();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const role = user.role?.toUpperCase();

    if (role !== allowedRole) {
        const dashboard =
            role === 'ASSIGNEE' ? '/assignee/dashboard' : '/dashboard';

        return <Navigate to={dashboard} replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
