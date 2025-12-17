// src/components/Dashboard.tsx

import React, { useEffect, useState } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { 
    CalendarCheck, PhoneCall, Clock, ArrowRight, 
    Activity, Megaphone
} from 'lucide-react';
import axios from 'axios';
import { StartCallComponent } from '../components/StartCallComponent'; 
import { DashboardContextType } from './DashboardLayout';

// Aktivite Tipi
interface ActivityItem {
    type: 'appointment' | 'call';
    msg: string;
    time: string;
}

// İstatistik Tipi
interface TodayStats {
    total_calls_today: number;
}

export function Dashboard() {
  const { user, creditData } = useOutletContext<DashboardContextType>();
  
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [stats, setStats] = useState<TodayStats>({ total_calls_today: 0 });
  const [loading, setLoading] = useState(true);

  // Kredi Verisi (Güvenli)
  const remainingMinutes = Number(creditData?.remaining_minutes || 0);

  // Verileri Çek
  useEffect(() => {
      const fetchData = async () => {
          try {
              // Paralel istek atarak hem aktiviteleri hem istatistikleri çekiyoruz
              const [actRes, statRes] = await Promise.all([
                  axios.get('/api/dashboard/activities'),
                  axios.get('/api/dashboard/stats') // Yeni eklediğimiz rota
              ]);
              
              if (Array.isArray(actRes.data)) {
                  setActivities(actRes.data);
              }
              
              if (statRes.data) {
                  setStats(statRes.data);
              }

          } catch (error) {
              console.warn("Dashboard verileri yüklenemedi:", error);
          } finally {
              setLoading(false);
          }
      };
      fetchData();
  }, []);

  return (
    <div className="space-y-8">
      
      {/* BAŞLIK */}
      <div className="flex justify-between items-end">
        <div>
            <h1 className="text-3xl font-bold text-white mb-2">
                Hoş Geldin, {user?.name ?? 'Eczacı'} 👋
            </h1>
            <p className="text-gray-400">Bugünün operasyon özeti.</p>
        </div>
      </div>

      {/* ARAMA BAŞLATMA */}
      <div className="mb-8">
          <StartCallComponent />
      </div>
      
      {/* KARTLAR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Kart 1: Kredi Durumu */}
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg relative overflow-hidden group hover:border-blue-500/50 transition-colors">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Clock className="w-24 h-24 text-blue-500" />
            </div>
            <div className="relative z-10">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1">Kalan Süre</h2>
                <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-white">{remainingMinutes.toFixed(1)}</span>
                    <span className="text-gray-500">dakika</span>
                </div>
                <div className="mt-4">
                    <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden">
                        <div 
                            className={`h-full rounded-full ${remainingMinutes < 50 ? 'bg-red-500' : 'bg-blue-500'}`} 
                            style={{ width: `${Math.min(remainingMinutes, 100)}%` }}
                        ></div>
                    </div>
                </div>
            </div>
        </div>

        {/* Kart 2: Toplam Görüşme (Canlı Veri) */}
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg hover:border-red-500/50 transition-colors group">
          <div className="flex items-center justify-between mb-4">
             <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Toplam Görüşme (Bugün)</h2>
             <PhoneCall className="w-6 h-6 text-red-500 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-4xl font-bold text-red-500">
            {stats.total_calls_today}
          </p>
          <p className="text-sm text-gray-500 mt-2">Gelen ve giden aramalar dahil.</p>
        </div>

        {/* Kart 3: Kampanya Kısayolu */}
        <Link to="/dashboard/campaigns" className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg hover:bg-gray-750 hover:border-purple-500/50 transition-all group block">
             <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Kampanyalar</h2>
                <Megaphone className="w-6 h-6 text-purple-500 group-hover:scale-110 transition-transform" />
             </div>
             <p className="text-gray-300 text-sm mb-4">
                Müşterilerinize toplu arama yaparak yeni fırsatları duyurun.
             </p>
             <span className="text-purple-400 text-sm font-medium flex items-center gap-1">
                Kampanya Yönetimi <ArrowRight className="w-4 h-4" />
             </span>
        </Link>

      </div>

      {/* --- SON İŞLEMLER LİSTESİ --- */}
      <div className="mt-8 bg-gray-800 rounded-xl border border-gray-700 overflow-hidden shadow-lg">
         <div className="p-6 border-b border-gray-700 flex items-center gap-2 bg-gray-800">
            <Activity className="w-5 h-5 text-green-500" />
            <h2 className="text-lg font-bold text-white">Son İşlemler</h2>
         </div>
         
         <div className="p-0">
            {loading ? (
                <div className="p-6 text-center text-gray-500 text-sm">Yükleniyor...</div>
            ) : activities.length === 0 ? (
                <div className="p-6 text-center text-gray-500 text-sm">Henüz bir işlem yok.</div>
            ) : (
                <div className="divide-y divide-gray-700">
                    {activities.map((act, index) => (
                        <div key={index} className="flex justify-between items-center p-4 hover:bg-gray-700/30 transition-colors">
                            <div className="flex items-center gap-4">
                                 <div className={`p-2 rounded-full ${act.type === 'appointment' ? 'bg-green-900/30 text-green-400' : 'bg-blue-900/30 text-blue-400'}`}>
                                     {act.type === 'appointment' ? <CalendarCheck className="w-5 h-5" /> : <PhoneCall className="w-5 h-5" />}
                                 </div>
                                 <span className="text-sm text-gray-200 font-medium">{act.msg}</span>
                            </div>
                            <span className="text-xs text-gray-500 bg-gray-900 px-2 py-1 rounded border border-gray-700">
                                {act.time}
                            </span>
                        </div>
                    ))}
                </div>
            )}
         </div>
      </div>
    </div>
  );
}