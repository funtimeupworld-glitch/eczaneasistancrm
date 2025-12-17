import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';

// --- GLOBAL BİLEŞENLER ---
import { VoiceAssistant } from './components/VoiceAssistant'; 

// --- LAYOUTS ---
import { DashboardLayout } from './components/DashboardLayout'; 
import { PublicLayout } from './components/layout/PublicLayout'; 

// =================================================================
// 1. CRM BİLEŞENLERİ (Mevcut sistemin tüm sayfaları)
// =================================================================
import { CRMLogin } from './components/CRMLogin';
import { Dashboard } from './components/Dashboard'; 
import { CallLogPage } from './components/CallLogPage'; 
import { CallDetailPage } from './components/CallDetailPage';
import { CreditsPage } from './components/CreditsPage';
import { Settings } from './components/Settings';
import { ProfilePage } from './components/ProfilePage';
import { CalendarPage } from './components/CalendarPage';
import { LeadsPage } from './components/LeadsPage';
import { CampaignsPage } from './components/CampaignsPage';
import { CampaignCreatePage } from './components/CampaignCreatePage';
import { CampaignDetailPage } from './components/CampaignDetailPage';
import { CategoriesPage } from './components/CategoriesPage';
import { ProductsPage } from './components/ProductsPage';
import { ForgotPasswordPage } from './components/ForgotPasswordPage';
import { ResetPasswordPage } from './components/ResetPasswordPage';
import { StaffPage } from './components/StaffPage';
import { ServicesPage } from './components/ServicesPage';
import { ReportAssistantPage } from './components/ReportAssistantPage';
import { AdminUsersPage } from './components/AdminUsersPage';

// =================================================================
// 2. PUBLIC WEB SİTESİ BİLEŞENLERİ (Yeni eklenenler)
// =================================================================
import { HomePage } from './components/public/HomePage';
import { CrmPage } from './components/public/CrmPage';
import { SutPage } from './components/public/SutPage';
import { PharmaPage } from './components/public/PharmaPage';
import { QuotePage } from './components/public/QuotePage';
import { AboutPage } from './components/public/AboutPage';
import { ContactPage } from './components/public/ContactPage';
import { PrivacyPage } from './components/public/PrivacyPage';

// --- AXIOS GLOBAL AYARLARI ---
// (Bu ayarlar önceden main.tsx içindeydi, şimdi buraya taşıdık ki uygulama başlarken yüklensin)
const token = localStorage.getItem('auth_token');
axios.defaults.baseURL = 'https://crm.eczaneasistan.com';
if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

// =================================================================
// 1. CRM UYGULAMASI (Eski sistemin birebir kopyası)
// =================================================================
const CRMApp = () => (
  <Routes>
    {/* Giriş ve Şifre İşlemleri */}
    <Route path="/" element={<CRMLogin />} />
    <Route path="/login" element={<CRMLogin />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

    {/* Dashboard ve Alt Sayfaları */}
    <Route path="/dashboard" element={<DashboardLayout />}>
       <Route index element={<Dashboard />} />
       <Route path="calendar" element={<CalendarPage />} />
       <Route path="calls" element={<CallLogPage />} />
       <Route path="calls/:id" element={<CallDetailPage />} />
       <Route path="credits" element={<CreditsPage />} />
       <Route path="settings" element={<Settings />} />
       <Route path="profile" element={<ProfilePage />} />
       <Route path="leads" element={<LeadsPage />} />
       <Route path="categories" element={<CategoriesPage />} />
       
       <Route path="campaigns" element={<CampaignsPage />} />
       <Route path="campaigns/create" element={<CampaignCreatePage />} />
       <Route path="campaigns/:id" element={<CampaignDetailPage />} />

       <Route path="products" element={<ProductsPage />} />
       
       <Route path="staff" element={<StaffPage />} />
       <Route path="services" element={<ServicesPage />} />
       <Route path="reports" element={<ReportAssistantPage />} />
       
       <Route path="admin/users" element={<AdminUsersPage />} />
    </Route>
    
    {/* CRM içinde hatalı bir linke gidilirse Login'e at */}
    <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes>
);

// =================================================================
// 2. PUBLIC WEB SİTESİ (Yeni Vitrin)
// =================================================================
const PublicApp = () => {
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  
  // Sadece web sitesinde görünen sabit sesli asistan butonu
  const FloatingVoiceButton = () => (
    <button 
        onClick={() => setIsVoiceOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full px-5 py-3 text-white shadow-2xl hover:scale-105 transition-transform group border border-white/20"
        title="Sesli Asistan"
    >
       <div className="relative">
         <span className="absolute -inset-1 rounded-full bg-white/30 animate-ping"></span>
         <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
       </div>
       <span className="font-bold text-sm tracking-wide group-hover:text-blue-100 transition-colors">Asistanla Keşfet</span>
    </button>
  );

  return (
    <>
      {isVoiceOpen && <VoiceAssistant onClose={() => setIsVoiceOpen(false)} />}
      <Routes>
        <Route element={<><PublicLayout /><FloatingVoiceButton /></>}>
            <Route path="/" element={<HomePage />} />
            
            {/* Ürün Sayfaları */}
            <Route path="/cozumler/crm-asistan" element={<CrmPage />} />
            <Route path="/cozumler/sut-asistan" element={<SutPage />} />
            <Route path="/cozumler/pharma-encyclopedia" element={<PharmaPage />} />
            
            {/* Diğer Linkler */}
            <Route path="/haberler" element={<PharmaPage />} /> 
            <Route path="/teklif-al" element={<QuotePage />} />
            
            {/* Kurumsal Sayfalar */}
            <Route path="/hakkimizda" element={<AboutPage />} />
            <Route path="/iletisim" element={<ContactPage />} />
            <Route path="/gizlilik" element={<PrivacyPage />} />
        </Route>
        
        {/* Sitede hatalı link olursa Ana Sayfaya at */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

// =================================================================
// ANA KONTROL MERKEZİ (Switch)
// =================================================================
export function App() {
  const currentHost = window.location.hostname;
  
  // MANTIK: Eğer adres içinde 'crm' veya 'portal' kelimesi geçiyorsa -> CRM Paneli açılır.
  // Geriye kalan her durumda (eczaneasistan.com, localhost vb.) -> Web Sitesi açılır.
  const isCrmMode = currentHost.includes('crm') || currentHost.includes('portal');

  return (
    <BrowserRouter>
      {/* Yeşil şerit (DebugOverlay) kaldırıldı */}
      {/* Mod Seçimi */}
      {isCrmMode ? <CRMApp /> : <PublicApp />}
    </BrowserRouter>
  );
}