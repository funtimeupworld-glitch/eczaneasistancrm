// src/components/CampaignDetailPage.tsx

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Loader, AlertCircle, ArrowLeft, Users, Check, Clock, XCircle, 
  PieChart as PieChartIcon, CheckSquare, PhoneOff, Trash,
  Smile, Frown, Meh, CalendarCheck
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// --- TİP TANIMLARI (GÜNCELLENDİ) ---
interface Lead {
  id: number;
  name: string;
  phone: string;
  pivot: {
    status: 'pending' | 'in_progress' | 'called' | 'failed' | 'completed';
    vapi_call_id: string | null;
    customer_sentiment?: 'olumlu' | 'olumsuz' | 'nötr' | null; // YENİ
    appointment_booked?: boolean | 0 | 1; // YENİ
    summary?: string | null; // YENİ (Görüşme özeti)
    failure_reason?: string | null;
  };
}

interface CampaignDetail {
  id: number;
  name: string;
  subject: string;
  campaign_text: string;
  status: 'pending' | 'in_progress' | 'completed' | 'draft';
  scheduled_at: string;
  leads: Lead[];
}

// Grafik Renkleri
const COLORS = {
  pending: '#3b82f6', // Mavi
  completed: '#22c55e', // Yeşil (Başarılı)
  failed: '#ef4444', // Kırmızı
  in_progress: '#eab308' // Sarı
};

export function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>(); 
  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();

  // 1. Kampanya detayını çek
  const fetchCampaignDetail = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await axios.get(`/api/campaigns/${id}`);
      setCampaign(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Kampanya detayı çekilemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchCampaignDetail();
  }, [id]);

  // 2. Raporlama Verisi Hesapla
  const reportData = useMemo(() => {
    if (!campaign) return null;

    const total = campaign.leads.length;
    const pending = campaign.leads.filter(l => l.pivot.status === 'pending').length;
    const inProgress = campaign.leads.filter(l => l.pivot.status === 'in_progress').length;
    // 'called' veya 'completed' başarılı sayılır
    const completed = campaign.leads.filter(l => l.pivot.status === 'completed' || l.pivot.status === 'called').length;
    const failed = campaign.leads.filter(l => l.pivot.status === 'failed').length;

    // Ek Analizler
    const appointments = campaign.leads.filter(l => l.pivot.appointment_booked).length;
    const positive = campaign.leads.filter(l => l.pivot.customer_sentiment === 'olumlu').length;

    const chartData = [
      { name: 'Beklemede', value: pending, color: COLORS.pending },
      { name: 'İşleniyor', value: inProgress, color: COLORS.in_progress },
      { name: 'Tamamlandı', value: completed, color: COLORS.completed },
      { name: 'Hata/Ulaşılamadı', value: failed, color: COLORS.failed },
    ].filter(item => item.value > 0); 

    return { total, pending, inProgress, completed, failed, chartData, appointments, positive };
  }, [campaign]);

  // İptal / Silme
  const handleDeleteCampaign = async () => {
    if (!campaign) return;
    const confirmMessage = campaign.status === 'pending' || campaign.status === 'draft'
      ? "Kampanyayı iptal etmek istediğinizden emin misiniz?"
      : "Bu kampanyayı ve raporlarını silmek istediğinizden emin misiniz?";

    if (window.confirm(confirmMessage)) {
      setIsDeleting(true);
      try {
        await axios.delete(`/api/campaigns/${campaign.id}`);
        alert('Kampanya silindi.');
        navigate('/dashboard/campaigns');
      } catch (err: any) {
        alert('Silme hatası oluştu.');
        setIsDeleting(false);
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
    });
  };

  // --- DURUM ETİKETİ BİLEŞENİ ---
  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
        case 'completed':
        case 'called':
            return <span className="flex items-center gap-1 px-2 py-1 rounded bg-green-900/50 text-green-400 text-xs border border-green-800"><Check className="w-3 h-3" /> Tamamlandı</span>;
        case 'failed':
            return <span className="flex items-center gap-1 px-2 py-1 rounded bg-red-900/50 text-red-400 text-xs border border-red-800"><XCircle className="w-3 h-3" /> Hata</span>;
        case 'in_progress':
            return <span className="flex items-center gap-1 px-2 py-1 rounded bg-yellow-900/50 text-yellow-400 text-xs border border-yellow-800 animate-pulse"><Loader className="w-3 h-3 animate-spin" /> Aranıyor</span>;
        default:
            return <span className="flex items-center gap-1 px-2 py-1 rounded bg-blue-900/50 text-blue-400 text-xs border border-blue-800"><Clock className="w-3 h-3" /> Bekliyor</span>;
    }
  };

  // --- DUYGU DURUMU BİLEŞENİ ---
  const SentimentBadge = ({ sentiment, booked }: { sentiment?: string | null, booked?: any }) => {
    if (booked) return <span className="flex items-center gap-1 text-green-400 font-bold"><CalendarCheck className="w-4 h-4" /> Randevu Aldı!</span>;
    if (sentiment === 'olumlu') return <span className="flex items-center gap-1 text-blue-400"><Smile className="w-4 h-4" /> Olumlu</span>;
    if (sentiment === 'olumsuz') return <span className="flex items-center gap-1 text-red-400"><Frown className="w-4 h-4" /> İlgilenmedi</span>;
    if (sentiment === 'nötr') return <span className="flex items-center gap-1 text-gray-400"><Meh className="w-4 h-4" /> Nötr</span>;
    return <span className="text-gray-600">-</span>;
  };

  if (isLoading) return <div className="flex justify-center p-12"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;
  if (error) return <div className="text-red-400 p-8 text-center">{error}</div>;
  if (!campaign || !reportData) return <p className="text-center p-8">Veri yok.</p>;

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <Link to="/dashboard/campaigns" className="flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Geri Dön
      </Link>

      {/* ÜST BİLGİ KARTI */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-8 shadow-lg">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h1 className="text-2xl font-bold text-white mb-1">{campaign.name}</h1>
                <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span>{formatDate(campaign.scheduled_at)}</span>
                    <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
                    <span>{campaign.subject || 'Konu Yok'}</span>
                </div>
            </div>
            <div className="flex gap-3">
                {/* Manuel Yenileme Butonu */}
                <button onClick={fetchCampaignDetail} className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white" title="Raporu Yenile">
                    <Loader className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
                <button 
                    onClick={handleDeleteCampaign} 
                    disabled={isDeleting || campaign.status === 'in_progress'}
                    className="p-2 bg-red-900/30 text-red-400 hover:bg-red-900/50 rounded-lg border border-red-900 transition-colors disabled:opacity-50"
                >
                    <Trash className="w-5 h-5" />
                </button>
            </div>
        </div>
        
        {/* Kampanya Metni */}
        <div className="mt-6 bg-gray-900/50 p-4 rounded-lg border border-gray-700/50">
            <h3 className="text-xs font-bold text-gray-500 uppercase mb-2">Sesli Asistan Metni</h3>
            <p className="text-gray-300 italic">"{campaign.campaign_text}"</p>
        </div>
      </div>

      {/* İSTATİSTİKLER VE GRAFİK */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Sol: Sayısal Veriler */}
        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-col items-center justify-center text-center">
                <span className="text-gray-400 text-xs uppercase font-bold mb-1">Hedef Kitle</span>
                <span className="text-3xl font-bold text-white">{reportData.total}</span>
            </div>
            <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-col items-center justify-center text-center">
                <span className="text-green-400 text-xs uppercase font-bold mb-1">Ulaşılan</span>
                <span className="text-3xl font-bold text-green-400">{reportData.completed}</span>
            </div>
            <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-col items-center justify-center text-center">
                <span className="text-blue-400 text-xs uppercase font-bold mb-1">Randevu Alan</span>
                <span className="text-3xl font-bold text-blue-400">{reportData.appointments}</span>
            </div>
            <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-col items-center justify-center text-center">
                <span className="text-purple-400 text-xs uppercase font-bold mb-1">Olumlu Tepki</span>
                <span className="text-3xl font-bold text-purple-400">{reportData.positive}</span>
            </div>
        </div>

        {/* Sağ: Grafik */}
        <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 h-48 relative">
             <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie data={reportData.chartData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={5} dataKey="value">
                        {reportData.chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{backgroundColor:'#1f2937', borderColor:'#374151', color:'#fff'}} itemStyle={{color:'#fff'}} />
                    <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{fontSize: '12px'}} />
                </PieChart>
            </ResponsiveContainer>
        </div>
      </div>

      {/* DETAYLI MÜŞTERİ LİSTESİ */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden shadow-lg">
        <div className="p-6 border-b border-gray-700 flex justify-between items-center">
            <h3 className="font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                Arama Detayları
            </h3>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="bg-gray-900/50 text-gray-400 uppercase text-xs">
                    <tr>
                        <th className="px-6 py-3">Müşteri</th>
                        <th className="px-6 py-3">Durum</th>
                        <th className="px-6 py-3">Sonuç / Analiz</th>
                        <th className="px-6 py-3">Görüşme Özeti</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                    {campaign.leads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-gray-700/30 transition-colors">
                            <td className="px-6 py-4">
                                <div className="font-medium text-white">{lead.name}</div>
                                <div className="text-gray-500 text-xs">{lead.phone}</div>
                            </td>
                            <td className="px-6 py-4">
                                <StatusBadge status={lead.pivot.status} />
                                {lead.pivot.failure_reason && (
                                    <div className="text-red-400 text-xs mt-1 max-w-[200px] truncate" title={lead.pivot.failure_reason}>
                                        {lead.pivot.failure_reason}
                                    </div>
                                )}
                            </td>
                            <td className="px-6 py-4">
                                <SentimentBadge sentiment={lead.pivot.customer_sentiment} booked={lead.pivot.appointment_booked} />
                            </td>
                            <td className="px-6 py-4">
                                {lead.pivot.summary ? (
                                    <p className="text-gray-300 text-xs leading-relaxed max-w-md line-clamp-2" title={lead.pivot.summary}>
                                        {lead.pivot.summary}
                                    </p>
                                ) : (
                                    <span className="text-gray-600 text-xs">-</span>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </div>

    </div>
  );
}