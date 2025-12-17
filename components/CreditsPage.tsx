import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    Wallet, TrendingDown, TrendingUp, Calendar, Filter, 
    Download, Loader, ArrowUpRight, ArrowDownLeft, CreditCard
} from 'lucide-react';
import { 
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    PieChart, Pie, Cell, Legend
} from 'recharts';

// Tipler
interface Transaction {
    id: number;
    type: 'usage' | 'deposit';
    amount_minutes: string;
    assistant_name: string | null;
    description: string;
    created_at: string;
}

interface CreditData {
    balance: number;
    total_used: string;
    total_added: string;
    transactions: {
        data: Transaction[];
    };
    chart_daily: { date: string; total: string }[];
    chart_campaign: { name: string; value: number }[];
    unique_assistants: string[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export function CreditsPage() {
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
    }, [filters]);

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
        setFilters({ ...filters, [e.target.name]: e.target.value });
    };

    // Yükleme Modalı (Basit Yönlendirme)
    const handleAddCredit = () => {
        window.open('https://portal.eczaneasistan.com', '_blank');
    };
    // --- YENİ: Asistan İsmini Temizleme Fonksiyonu ---
    const formatAssistantName = (name: string | null) => {
        if (!name) return 'Asistan';
        // Eğer isim "Vapi Asistan" ise veya "Vapi" içeriyorsa temizle
        // İsteğe göre sadece "Vapi Asistan"ı "Asistan" yapabiliriz.
        if (name === 'Vapi Asistan') return 'Asistan';
        return name.replace('Vapi ', ''); // "Vapi Merve" -> "Merve"
    };

    if (isLoading && !data) return <div className="flex justify-center items-center h-96"><Loader className="w-10 h-10 animate-spin text-blue-500" /></div>;

    return (
        <div className="max-w-7xl mx-auto space-y-6 p-4">
            <h1 className="text-3xl font-bold text-white flex items-center gap-3 mb-6">
                <CreditCard className="w-8 h-8 text-blue-500" /> Kredi ve Kullanım Geçmişi
            </h1>
            
            {/* --- ÜST BİLGİ KARTLARI --- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Bakiye */}
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10"><Wallet className="w-24 h-24 text-blue-500" /></div>
                    <h3 className="text-gray-400 font-medium mb-2">Mevcut Kredi Bakiyesi</h3>
                    <div className="flex items-end gap-2">
                        <span className="text-4xl font-bold text-white">{parseFloat(data?.balance.toString() || '0').toFixed(2)}</span>
                        <span className="text-blue-400 font-medium mb-1">Dakika</span>
                    </div>
                    <button 
                        onClick={handleAddCredit}
                        className="mt-4 w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-sm transition-colors"
                    >
                        Kredi Yükle
                    </button>
                </div>

                {/* Harcanan */}
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="text-gray-400 font-medium mb-2">Toplam Harcanan</h3>
                    <div className="flex items-end gap-2">
                        <span className="text-3xl font-bold text-white">{parseFloat(data?.total_used || '0').toFixed(2)}</span>
                        <span className="text-gray-400 text-sm mb-1">dk</span>
                    </div>
                    <div className="mt-4 p-2 bg-red-900/20 text-red-400 rounded text-xs flex items-center gap-2">
                        <TrendingDown className="w-4 h-4" /> Seçili dönemdeki kullanım
                    </div>
                </div>

                {/* Yüklenen */}
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="text-gray-400 font-medium mb-2">Toplam Yüklenen</h3>
                    <div className="flex items-end gap-2">
                        <span className="text-3xl font-bold text-white">{parseFloat(data?.total_added || '0').toFixed(2)}</span>
                        <span className="text-gray-400 text-sm mb-1">dk</span>
                    </div>
                    <div className="mt-4 p-2 bg-green-900/20 text-green-400 rounded text-xs flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" /> Seçili dönemdeki yükleme
                    </div>
                </div>
            </div>

            {/* --- FİLTRELER --- */}
            <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-2 text-gray-300 font-medium"><Filter className="w-4 h-4" /> Filtrele:</div>
                <select name="assistant" value={filters.assistant} onChange={handleFilterChange} className="bg-gray-700 text-white border border-gray-600 rounded-lg p-2 text-sm">
                    <option value="all">Tüm Asistanlar</option>
                    {data?.unique_assistants.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
                <input type="date" name="date_start" value={filters.date_start} onChange={handleFilterChange} className="bg-gray-700 text-white border border-gray-600 rounded-lg p-2 text-sm" />
                <span className="text-gray-500">-</span>
                <input type="date" name="date_end" value={filters.date_end} onChange={handleFilterChange} className="bg-gray-700 text-white border border-gray-600 rounded-lg p-2 text-sm" />
            </div>

            {/* --- GRAFİKLER --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Alan Grafiği */}
                <div className="lg:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700 h-80">
                    <h3 className="text-lg font-bold text-white mb-4">Günlük Kullanım Trendi</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data?.chart_daily}>
                            <defs>
                                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                            <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} tickFormatter={(str) => new Date(str).toLocaleDateString('tr-TR', {day:'numeric', month:'short'})} />
                            <YAxis stroke="#9ca3af" fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} />
                            <Area type="monotone" dataKey="total" stroke="#3b82f6" fillOpacity={1} fill="url(#colorTotal)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Pasta Grafik */}
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 h-80">
                    <h3 className="text-lg font-bold text-white mb-4">Kampanya Dağılımı</h3>
                    {data?.chart_campaign && data.chart_campaign.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={data.chart_campaign} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                    {data.chart_campaign.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex h-full items-center justify-center text-gray-500 text-sm">Veri yok</div>
                    )}
                </div>
            </div>

            {/* --- TABLO --- */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Tarih</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Açıklama</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Asistan</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">Tutar</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {data?.transactions.data.length === 0 ? (
                            <tr><td colSpan={4} className="p-8 text-center text-gray-400">Kayıt bulunamadı.</td></tr>
                        ) : (
                            data?.transactions.data.map((item) => (
                                <tr key={item.id} className="hover:bg-gray-700/30">
                                    <td className="px-6 py-4 text-gray-300 text-sm">
                                        {new Date(item.created_at).toLocaleDateString('tr-TR')} 
                                        <span className="text-gray-500 ml-2">{new Date(item.created_at).toLocaleTimeString('tr-TR', {hour:'2-digit', minute:'2-digit'})}</span>
                                    </td>
                                    <td className="px-6 py-4 text-white text-sm">{item.description}</td>
                                    <td className="px-6 py-4 text-gray-400 text-sm">{item.assistant_name || '-'}</td>
                                    <td className={`px-6 py-4 text-right font-bold text-sm ${item.type === 'deposit' ? 'text-green-400' : 'text-red-400'}`}>
                                        {item.type === 'deposit' ? '+' : '-'}{parseFloat(item.amount_minutes).toFixed(2)} dk
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}