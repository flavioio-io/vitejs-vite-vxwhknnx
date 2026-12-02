import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Cadastro from './pages/Cadastro';
import Dashboard from './pages/Dashboard';
import Treinos from './pages/Treinos';
import Analise from './pages/Analise';
import Onboarding from './pages/Onboarding'; // <--- Nova Rota

function App() {
  return (
    <BrowserRouter>
      {/* O Navbar foi mantido perfeitamente intacto e global */}
      <Navbar /> 
      
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        
        {/* Nova etapa obrigatória após o cadastro */}
        <Route path="/onboarding" element={<Onboarding />} />
        
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/treinos" element={<Treinos />} />
        <Route path="/analise" element={<Analise />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;