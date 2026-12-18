import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [submitting, setSubmitting] = useState(false)

    async function handleSubmit(e) {
        e.preventDefault(); 
        setErrorMessage("");
        setSubmitting(true);

        try {
            await login(email, password);
            navigate('/recommendations');
        } catch {
            setErrorMessage("Incorrect email or password");
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <h1>Log in</h1>
                <input
                    type="email"
                    placeholder="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                /> 
                <input
                    type="password"
                    placeholder="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
            {errorMessage && <p>{errorMessage}</p>}
            <button 
            type="submit"
            disabled={submitting}
            >
            {submitting ? "Logging in..." : "Log in"}
            </button>
            <p>
                Don't have an account? <Link to="/signup">Sign up</Link>
            </p>
        </form>
    );
}