import { Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ProtectedRoute from './components/ProtectedRoute';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home'
import Recommendations from './pages/Recommendations';
import NavBar from './components/NavBar';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import MyGames from './pages/MyGames';
import GameDetail from './pages/GameDetail';
import BackToTop from './components/BackToTop';

function App() {
  return (
    <>
      <NavBar/>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
        <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />
        <Route path="/recommendations" element={<ProtectedRoute><Recommendations/></ProtectedRoute>} />
        <Route path="/onboarding" element={<ProtectedRoute><Onboarding/></ProtectedRoute>} />
        <Route path="/my-games" element={<ProtectedRoute><MyGames/></ProtectedRoute>} />
        <Route path="/games/:id" element={<GameDetail />} />
      </Routes>
      <BackToTop />
    </>
  );
}

export default App;