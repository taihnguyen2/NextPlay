import { Link, useNavigate, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { token, logout } = useAuth();
    const navigate = useNavigate();

    function handleLogout() {
        logout()
        navigate('/')
    }

    return (
         <nav className="navbar">
            <Link to="/" className="logo">NextPlay</Link>

            <div className="nav-links">
                <NavLink to="/" end>Home</NavLink>
                {token ? (
                    <>  
                        <NavLink to="/recommendations">My recommendations</NavLink>
                        <NavLink to="/my-games">My games</NavLink>
                        <NavLink to="/onboarding">Edit preferences</NavLink>
                        <button onClick={handleLogout}>Log out</button>
                    </>
                ) : (
                    <>
                        <NavLink to="/login">Log in</NavLink>
                        <NavLink to="/signup">Sign up</NavLink>
                    </>
                )}
            </div>
        </nav>
    );
}