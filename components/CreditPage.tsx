import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    Wallet, TrendingDown, TrendingUp, Calendar, Filter, 
    Download, Loader, ArrowUpRight, ArrowDownLeft 
} from 'lucide-react';
import { 
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';

// Tipler
interface Transaction {
    id: number;
    type: 'usage' | 'deposit';
    amount_minutes: string; // Decimal string gelir
    assistant_name: string | null;
    description: string;
    created_at: string;
    campaign_id: number | null;
}

interface CreditData {
    balance: number;
    total_used: string;
    total_added: string;
    transactions: {
        data: Transaction[];
        current_page: number;
        last_page: number;
    };
    chart_daily: { date: string; total: string }[];
    chart_campaign: { name: string; value: number }[];
    unique_assistants: string[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export function CreditPage() {
    const [data, setData] = useState<CreditData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    
    // Filtreler
    const [filters, setFilters] = useState({
        assistant: 'all',
        date_start: '',
        date_end: ''
    });

    const fetchData = async () => {
        setIsLoading(true);
        try {
            // Query string oluştur
            const params = new URLSearchParams();
            if (filters.assistant !== 'all') params.append('assistant', filters.assistant);
            if (filters.date_start) params.append('date_start', filters.date_start);
            if (filters.date_end) params.append('date_end', filters.date_end);

            const res = await axios.get(`/api/credits/history?${params.toString()}`);
            setData(res.data);
        } catch (err) {
            console.error("Kredi verileri çekilemedi", err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [filters]); // Filtreler değişince yeniden çek

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
        setFilters({ ...filters, [e.target.name]: e.target.value });
    };

    if (isLoading && !data) {
        return <div className="flex justify-center items-center h-96"><Loader className="w-10 h-10 animate-spin text-blue-500" /></div>;
    }

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            
            {/* --- ÜST BİLGİ KARTLARI --- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* 1. Mevcut Bakiye */}
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Wallet className="w-24 h-24 text-blue-500" />
                    </div>
                    <h3 className="text-gray-400 font-medium mb-2">Mevcut Kredi Bakiyesi</h3>
                    <div className="flex items-end gap-2">
                        <span className="text-4xl font-bold text-white">{parseFloat(data?.balance.toString() || '0').toFixed(2)}</span>
                        <span className="text-blue-400 font-medium mb-1">Dakika</span>
                    </div>
                    <p className="text-sm text-gray-500 mt-4">Anlık kullanılabilir süre</p>
                </div>

                {/* 2. Toplam Harcanan (Filtreye Göre) */}
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className="text-gray-400 font-medium mb-2">Toplam Harcanan</h3>
                            <div className="flex items-end gap-2">
                                <span className="text-3xl font-bold text-white">{parseFloat(data?.total_used || '0').toFixed(2)}</span>
                                <span className="text-gray-400 text-sm mb-1">dk</span>
                            </div>
                        </div>
                        <div className="p-3 bg-red-900/30 rounded-lg text-red-400">
                            <TrendingDown className="w-6 h-6" />
                        </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-4">Seçili tarih aralığında</p>
                </div>

                {/* 3. Toplam Yüklenen */}
                <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className="text-gray-400 font-medium mb-2">Toplam Yüklenen</h3>
                            <div className="flex items-end gap-2">
                                <span className="text-3xl font-bold text-white">{parseFloat(data?.total_added || '0').toFixed(2)}</span>
                                <span className="text-gray-400 text-sm mb-1">dk</span>
                            </div>
                        </div>
                        <div className="p-3 bg-green-900/30 rounded-lg text-green-400">
                            <TrendingUp className="w-6 h-6" />
                        </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-4">Seçili tarih aralığında</p>
                </div>
            </div>

            {/* --- GRAFİKLER VE FİLTRELER --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* SOL: Çizgi Grafik (Zaman İçinde Kullanım) */}
                <div className="lg:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
                        <h3 className="text-lg font-bold text-white">Günlük Kullanım Trendi</h3>
                        
                        {/* FİLTRE BAR */}
                        <div className="flex gap-2">
                            <select 
                                name="assistant" 
                                value={filters.assistant} 
                                onChange={handleFilterChange}
                                className="bg-gray-700 text-sm text-white border border-gray-600 rounded-lg p-2"
                            >
                                <option value="all">Tüm Asistanlar</option>
                                {data?.unique_assistants.map(name => (
                                    <option key={name} value={name}>{name}</option>
                                ))}
                            </select>
                            <input 
                                type="date" 
                                name="date_start"
                                value={filters.date_start} 
                                onChange={handleFilterChange}
                                className="bg-gray-700 text-sm text-white border border-gray-600 rounded-lg p-2" 
                            />
                        </div>
                    </div>

                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data?.chart_daily}>
                                <defs>
                                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                                <XAxis 
                                    dataKey="date" 
                                    stroke="#9ca3af" 
                                    fontSize={12} 
                                    tickFormatter={(str) => new Date(str).toLocaleDateString('tr-TR', {day:'numeric', month:'short'})}
                                />
                                <YAxis stroke="#9ca3af" fontSize={12} unit=" dk" />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }}
                                    itemStyle={{ color: '#fff' }}
                                    labelFormatter={(label) => new Date(label).toLocaleDateString('tr-TR', {day:'numeric', month:'long', year:'numeric'})}
                                />
                                <Area 
                                    type="monotone" 
                                    dataKey="total" 
                                    stroke="#3b82f6" 
                                    strokeWidth={3}
                                    fillOpacity={1} 
                                    fill="url(#colorTotal)" 
                                    name="Kullanım"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* SAĞ: Pasta Grafik (Kampanya Dağılımı) */}
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="text-lg font-bold text-white mb-4">Kampanya Bazlı Harcama</h3>
                    <div className="h-64 w-full">
                        {data?.chart_campaign && data.chart_campaign.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={data.chart_campaign}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {data.chart_campaign.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip 
                                        contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} 
                                        formatter={(value: number) => `${value.toFixed(2)} dk`}
                                    />
                                    <Legend layout="horizontal" verticalAlign="bottom" align="center" iconType="circle" />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                                Veri bulunamadı.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* --- DETAYLI İŞLEM TABLOSU --- */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <div className="p-6 border-b border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-white">İşlem Geçmişi Detayları</h3>
                    <button className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1">
                        <Download className="w-4 h-4" /> Excel İndir
                    </button>
                </div>
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Tarih / Saat</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">İşlem / Kampanya</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Asistan</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">Tutar (Dk)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {data?.transactions.data.length === 0 ? (
                            <tr><td colSpan={4} className="p-8 text-center text-gray-400">Kayıt bulunamadı.</td></tr>
                        ) : (
                            data?.transactions.data.map((item) => (
                                <tr key={item.id} className="hover:bg-gray-700/30 transition-colors">
                                    <td className="px-6 py-4 text-gray-300 text-sm">
                                        {new Date(item.created_at).toLocaleDateString('tr-TR')} 
                                        <span className="text-gray-500 ml-2">{new Date(item.created_at).toLocaleTimeString('tr-TR', {hour:'2-digit', minute:'2-digit'})}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-white font-medium text-sm">{item.description}</div>
                                        {item.type === 'deposit' && <span className="text-xs text-green-400 bg-green-900/30 px-2 py-0.5 rounded mt-1 inline-block">Yükleme</span>}
                                    </td>
                                    <td className="px-6 py-4 text-gray-400 text-sm">
                                        {item.assistant_name || '-'}
                                    </td>
                                    <td className={`px-6 py-4 text-right font-bold text-sm ${item.type === 'deposit' ? 'text-green-400' : 'text-red-400'}`}>
                                        <div className="flex items-center justify-end gap-1">
                                            {item.type === 'deposit' ? '+' : '-'}
                                            {parseFloat(item.amount_minutes).toFixed(2)} dk
                                            {item.type === 'deposit' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
                
                {/* Basit Sayfalama (Gerekirse Geliştirilebilir) */}
                <div className="p-4 border-t border-gray-700 bg-gray-800/50 text-center text-xs text-gray-500">
                    Toplam {data?.transactions.data.length} kayıt gösteriliyor.
                </div>
            </div>
        </div>
    );
}