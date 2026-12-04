import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import AllTwibbonsPage from './pages/AllTwibbonsPage';
import TwibbonDetailPage from './pages/TwibbonDetailPage';
import EditorPage from './pages/EditorPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/semua-twibbon" element={<AllTwibbonsPage />} />
            <Route path="/twibbon/:id" element={<TwibbonDetailPage />} />
            <Route path="/buat" element={<EditorPage />} />
            <Route path="/buat/:id" element={<EditorPage />} />
            <Route path="/setup" element={<EditorPage />} />
            <Route path="/setup/:id" element={<EditorPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
