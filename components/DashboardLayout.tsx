// src/components/DashboardLayout.tsx

import React, { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom'; 
import { 
  Home, Phone, Settings, CreditCard, LogOut, User, Menu, X, 
  Clock, 
  Calendar, UserCircle, Users, Megaphone, Tags, Package, AlertCircle,
  Stethoscope, UsersRound,
  ShieldCheck 
} from 'lucide-react';
import axios from 'axios';

axios.defaults.withCredentials = true;

interface User {
  id: number;
  name: string;
  email: string;
  role: 'super_admin' | 'eczaci';
  features: { [key: string]: boolean } | null;
  credits_minutes: number;
  vapi_assistant_id: string;
  phone_number: string;
  vapi_phone_number_id?: string | null;
  remaining_minutes?: number;
}

interface CreditData {
  remaining_minutes: number;
}

export type DashboardContextType = {
  user: User | null;
  creditData: CreditData | null;
};

export function DashboardLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [creditData, setCreditData] = useState<CreditData | null>(null); 
  
  const navigate = useNavigate();
  const location = useLocation(); 
  const userRef = useRef<User | null>(null);

  const fetchCredit = async () => {
    try {
      const response = await axios.get('/api/user/credit');
      const data = response.data;
      const creditInfo = data.data || data; 
      
      if (creditInfo && typeof creditInfo.remaining_minutes !== 'undefined') {
        setCreditData({ remaining_minutes: creditInfo.remaining_minutes });
      }
    } catch (err) {
      console.error("Kredi bilgisi alınamadı.");
    }
  };

  useEffect(() => {
    let isMounted = true;

    const initDashboard = async () => {
    const currentToken = localStorage.getItem('auth_token');
    if (currentToken) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${currentToken}`;
    }
    
    try {
        const userRes = await axios.get('/api/user');
        const userData = userRes.data.data || userRes.data;

        if (!isMounted) return;

        if (userData && userData.email) {
            setUser(userData);
            userRef.current = userData; 
            await fetchCredit();
        } else {
            setUser(null);
            userRef.current = null;
        }
      } catch (error: any) {
        if (!isMounted) return;
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
             navigate('/');
        } else {
             setUser(null);
        }
      } finally {
        if (isMounted) setLoadingUser(false);
      }
    };

    initDashboard();

    const intervalId = setInterval(() => {
        if (userRef.current) {
            fetchCredit();
        }
    }, 60000);

    return () => {
        isMounted = false;
        clearInterval(intervalId);
    };
  }, []); 

  const handleLogout = async () => {
    try {
      await axios.post('/api/logout'); 
      localStorage.removeItem('auth_token');
      document.cookie.split(";").forEach(function(c) {
          document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/;domain=.eczaneasistan.com");
          document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/;domain=.crm.eczaneasistan.com");
      });
      window.location.href = '/';
    } catch (error) {
      console.error("Çıkış hatası", error);
      window.location.href = '/';
    }
  };
  
  const isActiveLink = (path: string) => {
    return location.pathname === path;
  };

  if (loadingUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-gray-400">Yükleniyor...</span>
        </div>
      </div>
    );
  }

  if (!user) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
          <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Oturum Hatası</h1>
          <p className="text-gray-400 mb-6">Oturumunuz sonlanmış veya veriler alınamıyor.</p>
          <button onClick={() => window.location.href = '/'} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg">
            Giriş Sayfasına Dön
          </button>
        </div>
      );
  }
  
  const canUserUseFeature = (featureName: string): boolean => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    if (user.features && user.features[featureName] === true) return true;
    return false;
  };

  const isSuperAdmin = user && user.role === 'super_admin';

  // Güvenli Kredi Hesaplama
  const safeCredit = creditData && creditData.remaining_minutes ? Number(creditData.remaining_minutes) : 0;

  // --- MENÜ LİSTESİ ---
  const menuItems = [
    { icon: Home, label: 'Ana Panel', path: '/dashboard' },
    
    // --- DÜZELTME BURADA: Rapor Takip Linki Eski Haline Döndü ---
    ...(canUserUseFeature('rapor_takip') ? [{ icon: AlertCircle, label: 'Rapor Takip Asistanı', path: '/dashboard/reports' }] : []),
    
    ...(canUserUseFeature('randevu_takvimi') ? [{ icon: Calendar, label: 'Randevu Takvimi', path: '/dashboard/calendar' }] : []),
    
    { icon: Users, label: 'Potansiyel Müşteriler', path: '/dashboard/leads' },
    { icon: Tags, label: 'Müşteri Kategorileri', path: '/dashboard/categories' },
    
    { icon: UsersRound, label: 'Personel Yönetimi', path: '/dashboard/staff' },
    { icon: Stethoscope, label: 'Hizmet & İşlem Türleri', path: '/dashboard/services' },
    
    { icon: Package, label: 'Stok Yönetimi', path: '/dashboard/products' },
    { icon: Megaphone, label: 'Kampanyalar', path: '/dashboard/campaigns' },
    { icon: Phone, label: 'Görüşme Kayıtları', path: '/dashboard/calls' },
    
    { icon: CreditCard, label: 'Kredi ve Kullanım', path: '/dashboard/credits' },
    { icon: Settings, label: 'Asistan Ayarları', path: '/dashboard/settings' },
    { icon: UserCircle, label: 'Profilim ve Şifre', path: '/dashboard/profile' },
  ];

  return (
    <div className="flex min-h-screen bg-gray-900 text-white">
      
      {/* SIDEBAR */}
      <nav className={`fixed lg:static z-30 inset-y-0 left-0 w-64 bg-gray-800 border-r border-gray-700 p-6 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300 ease-in-out flex flex-col`}>
        <div className="flex items-center justify-between mb-10">
          <span className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-red-500 bg-clip-text text-transparent">
            EczaneAsistan
          </span>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <ul className="space-y-2 flex-1 overflow-y-auto">
          {menuItems.map((item) => (
            <li key={item.path}>
                <Link to={item.path} className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${isActiveLink(item.path) ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}>
                    <item.icon className="w-5 h-5" /> 
                    {item.label}
                </Link>
            </li>
          ))}

          {isSuperAdmin && (
            <>
              <li className="mt-4 pt-4 border-t border-gray-700">
                <span className="text-xs font-semibold text-gray-500 uppercase px-3">Süper Admin</span>
              </li>
              <li>
                <Link to="/dashboard/admin/users" className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${isActiveLink('/dashboard/admin/users') ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}>
                  <ShieldCheck className="w-5 h-5" />
                  Eczacı Yönetimi
                </Link>
              </li>
            </>
          )}
        </ul>
      </nav>

      {/* CONTENT */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-gray-800 border-b border-gray-700 p-4 flex justify-between items-center shadow-md z-20">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-400 hover:text-white">
                <Menu className="w-6 h-6" />
            </button>
            <div className="hidden lg:block w-1/3"></div>
            
            <div className="flex justify-center w-1/3">
                 {creditData && (
                    <a href="https://portal.eczaneasistan.com" target="_blank" rel="noopener noreferrer" 
                       className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold border transition-all ${
                           safeCredit > 10 
                           ? 'bg-green-900/30 text-green-400 border-green-700 hover:bg-green-900/50' 
                           : 'bg-red-900/30 text-red-400 border-red-700 hover:bg-red-900/50 animate-pulse'
                       }`}>
                        <Clock className="w-4 h-4" />
                        {safeCredit.toFixed(1)} dk Kredi
                    </a>
                 )}
            </div>

            <div className="flex items-center justify-end gap-4 w-1/3">
                <div className="hidden md:flex items-center gap-2 text-sm text-gray-300">
                    <UserCircle className="w-5 h-5" />
                    <span>{user.name || user.email}</span>
                </div>
                <button 
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-3 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/40 transition-colors text-sm font-medium border border-red-900"
                    title="Çıkış Yap"
                >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden md:inline">Çıkış</span>
                </button>
            </div>
        </header>

        <main className="flex-1 overflow-auto p-6 bg-gray-900">
            <Outlet context={{ user, creditData } satisfies DashboardContextType} />
        </main>
      </div>
    </div>
  );
}