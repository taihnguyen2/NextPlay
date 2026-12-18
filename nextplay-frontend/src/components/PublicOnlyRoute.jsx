import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PublicOnlyRoute({ children }) {
    // 1. get the token from useAuth()
    const { token } = useAuth();

    // 2. if there IS a token (the user is logged in),
    //    return a redirect to /recommendations
    //    (same <Navigate ... replace /> as ProtectedRoute, different path)
    if(token) {
        return <Navigate to="/recommendations" replace />
    }
    // 3. otherwise, return children
    return children
}