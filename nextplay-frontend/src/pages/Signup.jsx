import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function Signup() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault(); 
        setErrorMessage("");
        setSubmitting(true)

        try {
            const body = {
                email: email,
                password: password
            }
            await api.post('/signup', body);
            await login(email,password);
            navigate('/onboarding');
        } catch (err) {
            if(err.response?.status === 409) {
                setErrorMessage("That email is already registered")
            } else if(err.response?.status === 422) {
                setErrorMessage("Enter a valid email and a password of at least 8 characters")
            } else {
                setErrorMessage("Couldn't sign up. Try again.")
            }
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <h1>Sign up</h1>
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
                    minLength={8}
                />
            {errorMessage && <p>{errorMessage}</p>}
            <button 
            type="submit"
            disabled={submitting}
            >
                {submitting ? "Signing up..." : "Sign up"}
            </button>
            <p>
                Already have an account? <Link to ="/login">Log in</Link>
            </p>
        </form>
    );
}