import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, LogIn } from 'lucide-react';
import { ParticleLights } from '../ui/particle-lights';

export const PublicLayout: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#0f172a] text-white font-sans selection:bg-blue-500/30">
      <div className="fixed inset-0 z-0 pointer-events-none">
          <ParticleLights /> 
      </div>

      <nav 
        className={`fixed top-0 w-full z-50 transition-all duration-300 border-b ${
          isScrolled 
            ? 'bg-[#0f172a]/90 backdrop-blur-md border-gray-800 py-3' 
            : 'bg-transparent border-transparent py-5'
        }`}
      >
        <div className="container mx-auto px-4 flex justify-between items-center">
          
          <Link to="/" className="flex items-center gap-2 group">
             <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg group-hover:shadow-blue-500/50 transition-all">
                <span className="font-bold text-xl">EA</span>
             </div>
             <div className="flex flex-col">
                <span className="font-bold text-lg leading-none tracking-tight">ECZANE</span>
                <span className="text-xs text-blue-400 font-medium tracking-widest">ASİSTAN</span>
             </div>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-sm font-medium hover:text-blue-400 transition-colors">Ana Sayfa</Link>
            
            <div className="relative group">
                <button className="flex items-center gap-1 text-sm font-medium hover:text-blue-400 transition-colors py-2">
                    Çözümlerimiz <ChevronDown className="w-3 h-3" />
                </button>
                <div className="absolute top-full left-0 w-64 bg-[#1e293b] border border-gray-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform translate-y-2 group-hover:translate-y-0 p-2">
                    <Link to="/cozumler/crm-asistan" className="block px-4 py-3 rounded-lg hover:bg-white/5 group/item">
                        <div className="text-blue-400 font-bold text-sm group-hover/item:text-blue-300">Sesli Yönetim & CRM</div>
                        <div className="text-xs text-gray-400">Hasta takibi ve akıllı asistan</div>
                    </Link>
                    <Link to="/cozumler/sut-asistan" className="block px-4 py-3 rounded-lg hover:bg-white/5 group/item">
                        <div className="text-red-400 font-bold text-sm group-hover/item:text-red-300">SUT & Reçete Analiz</div>
                        <div className="text-xs text-gray-400">Kesinti önleme sistemi</div>
                    </Link>
                    <Link to="/cozumler/pharma-encyclopedia" className="block px-4 py-3 rounded-lg hover:bg-white/5 group/item">
                        <div className="text-purple-400 font-bold text-sm group-hover/item:text-purple-300">Pharma Encyclopedia</div>
                        <div className="text-xs text-gray-400">Dijital ilaç kütüphanesi</div>
                    </Link>
                </div>
            </div>

            <Link to="/haberler" className="text-sm font-medium hover:text-blue-400 transition-colors">Haberler & Blog</Link>
          </div>

          <div className="hidden md:flex items-center gap-4">
            
            <div className="relative group">
                <button className="flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:text-white transition-colors">
                    <LogIn className="w-4 h-4" /> Giriş Yap
                </button>
                <div className="absolute top-full right-0 w-56 bg-[#1e293b] border border-gray-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all p-2">
                    {/* CRM LINKI DUZELTILDI: portal yerine crm yapıldı */}
                    <a href="https://crm.eczaneasistan.com" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/5 text-sm">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div> CRM Paneli
                    </a>
                    <a href="https://kontrol.eczaneasistan.com" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/5 text-sm">
                        <div className="w-2 h-2 rounded-full bg-red-500"></div> Kontrol & SUT
                    </a>
                </div>
            </div>

            <Link to="/teklif-al" className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-lg text-sm font-bold shadow-lg shadow-blue-500/20 transition-all transform hover:scale-105">
                Teklif Al
            </Link>
          </div>

          <button className="md:hidden text-white" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
             {isMobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {isMobileMenuOpen && (
            <div className="md:hidden bg-[#0f172a] border-t border-gray-800 p-4 space-y-4">
                <Link to="/cozumler/crm-asistan" className="block text-gray-300">CRM & Sesli Asistan</Link>
                <Link to="/cozumler/sut-asistan" className="block text-gray-300">SUT Analiz</Link>
                <Link to="/cozumler/pharma-encyclopedia" className="block text-gray-300">Ansiklopedi</Link>
                <a href="https://crm.eczaneasistan.com" className="block text-blue-400">CRM Giriş</a>
                <Link to="/teklif-al" className="block w-full text-center py-3 bg-blue-600 rounded-lg font-bold">Teklif Al</Link>
            </div>
        )}
      </nav>

      <main className="relative z-10 pt-20">
        <Outlet />
      </main>

      <footer className="relative z-10 bg-[#020617] border-t border-gray-800 pt-16 pb-8">
        <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-4 gap-12 mb-12">
                <div className="col-span-1 md:col-span-2">
                    <h3 className="text-2xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">EczaneAsistan</h3>
                    <p className="text-gray-400 max-w-sm">
                        Sağlık profesyonelleri için yapay zeka destekli yönetim, analiz ve bilgi sistemleri. Geleceğin eczanelerini bugünden inşa ediyoruz.
                    </p>
                </div>
                <div>
                    <h4 className="font-bold text-white mb-4">Ürünler</h4>
                    <ul className="space-y-2 text-gray-400 text-sm">
                        <li><Link to="/cozumler/crm-asistan" className="hover:text-blue-400">CRM & Sesli Asistan</Link></li>
                        <li><Link to="/cozumler/sut-asistan" className="hover:text-red-400">SUT Reçete Kontrol</Link></li>
                        <li><Link to="/cozumler/pharma-encyclopedia" className="hover:text-purple-400">Pharma Encyclopedia</Link></li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-bold text-white mb-4">Kurumsal</h4>
                    <ul className="space-y-2 text-gray-400 text-sm">
                        <li><Link to="/hakkimizda" className="hover:text-blue-400">Hakkımızda</Link></li>
                        <li><Link to="/iletisim" className="hover:text-blue-400">İletişim</Link></li>
                        <li><Link to="/gizlilik" className="hover:text-blue-400">Gizlilik Politikası</Link></li>
                    </ul>
                </div>
            </div>
            <div className="border-t border-gray-800 pt-8 text-center text-gray-500 text-sm">
                &copy; 2025 EczaneAsistan.com | MERKI INTERNATIONAL LLC
            </div>
        </div>
      </footer>
    </div>
  );
};