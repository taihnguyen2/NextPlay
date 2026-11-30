import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ProtectedRoute from './components/ProtectedRoute';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/recommendations" element={<ProtectedRoute><h1>Recommendations (coming soon)</h1></ProtectedRoute>} />
      <Route path="/onboarding" element={<ProtectedRoute><Onboarding/></ProtectedRoute>} />
    </Routes>
  );
}

export default App;