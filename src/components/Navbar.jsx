import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Activity } from 'lucide-react';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <nav className="w-full border-b border-[#181D23] bg-[#0B0D10] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
        
        {/* Marca: Next Spin */}
        <div 
          onClick={() => navigate('/')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="bg-[#12161B] p-2 rounded-lg border border-[#181D23] transition-colors group-hover:border-[#10B981]">
            <Activity size={22} className="text-[#10B981]" />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-[#F5F7FA]">
            NEXT<span className="text-[#94A0AE] font-medium">SPIN</span>
          </span>
        </div>

        {/* Ações / Links */}
        <div>
          {isHome && (
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate('/login')}
                className="text-[#94A0AE] hover:text-[#F5F7FA] font-medium px-4 py-2 transition-colors"
              >
                Entrar
              </button>
              <button 
                onClick={() => navigate('/cadastro')}
                className="bg-[#10B981] hover:bg-[#059669] text-[#0B0D10] font-bold px-5 py-2 rounded-lg transition-colors"
              >
                Criar Conta
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}