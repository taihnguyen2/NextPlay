import { Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ProtectedRoute from './components/ProtectedRoute';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home'
import Recommendations from './pages/Recommendations';
import NavBar from './components/Navbar'

function App() {
  return (
    <>
      <NavBar/>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/recommendations" element={<ProtectedRoute><Recommendations/></ProtectedRoute>} />
        <Route path="/onboarding" element={<ProtectedRoute><Onboarding/></ProtectedRoute>} />
      </Routes>
    </>
  );
}

export default App;