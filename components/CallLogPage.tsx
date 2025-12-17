import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Phone, CheckCircle, XCircle, Search, ArrowDownLeft, ArrowUpRight, FileText } from 'lucide-react';

interface CallLog {
  id: number;
  patient_report_id: number | null;
  customer_number: string | null;
  status: 'success' | 'failed' | 'no-answer' | 'pending' | 'completed';
  transcript: string | null;
  summary: string | null;
  duration_minutes: number;
  direction: 'Gelen' | 'Giden' | null;
  created_at: string;
  vapi_call_id: string | null;
  patientReport?: {
    id: number;
    report_name: string;
    lead?: {
      name: string;
      phone: string;
    }
  };
}

// export function kullanarak main.tsx'teki { CallLogPage } importunu karşılıyoruz
export function CallLogPage() {
  const [logs, setLogs] = useState<CallLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const fetchLogs = async () => {
      setIsLoading(true);
      try {
        const response = await axios.get('/api/reports/all-logs');
        setLogs(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        setError('Görüşme kayıtları yüklenemedi.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const searchLower = searchTerm.toLowerCase();
      
      const patientName = log.patientReport?.lead?.name || 'Misafir';
      const reportName = log.patientReport?.report_name || '';
      const phone = log.patientReport?.lead?.phone || log.customer_number || '';

      const matchesSearch = 
        patientName.toLowerCase().includes(searchLower) ||
        reportName.toLowerCase().includes(searchLower) ||
        phone.includes(searchLower);

      const matchesStatus = statusFilter === 'all' || log.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [logs, searchTerm, statusFilter]);

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
      case 'completed': 
        return <span className="px-2 py-1 rounded-full bg-green-900/50 text-green-400 text-xs font-medium border border-green-800 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Başarılı</span>;
      case 'failed': 
        return <span className="px-2 py-1 rounded-full bg-red-900/50 text-red-400 text-xs font-medium border border-red-800 flex items-center gap-1"><XCircle className="w-3 h-3" /> Başarısız</span>;
      default: 
        return <span className="px-2 py-1 rounded-full bg-gray-700 text-gray-300 text-xs font-medium border border-gray-600">İşlemde</span>;
    }
  };

  const getDirectionIcon = (log: CallLog) => {
    if (log.direction === 'Giden') {
        return <div className="flex items-center gap-2 text-blue-400" title="Giden Arama"><ArrowUpRight className="w-5 h-5" /> <span className="text-xs">Giden</span></div>;
    }
    if (log.direction === 'Gelen') {
        return <div className="flex items-center gap-2 text-green-400" title="Gelen Arama"><ArrowDownLeft className="w-5 h-5" /> <span className="text-xs">Gelen</span></div>;
    }
    if (log.patient_report_id) {
        return <div className="flex items-center gap-2 text-blue-400" title="Giden Arama"><ArrowUpRight className="w-5 h-5" /> <span className="text-xs">Giden</span></div>;
    }
    return <div className="flex items-center gap-2 text-green-400" title="Gelen Arama"><ArrowDownLeft className="w-5 h-5" /> <span className="text-xs">Gelen</span></div>;
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Phone className="w-8 h-8 text-blue-500" /> Görüşme Kayıtları
          </h1>
          <p className="text-gray-400 mt-1">Tüm gelen ve giden aramaların detaylı listesi.</p>
        </div>
      </div>

      <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="İsim, rapor adı veya telefon ile ara..." 
            className="w-full bg-gray-700 text-white pl-10 p-3 rounded-lg border border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <select 
          className="bg-gray-700 text-white p-3 rounded-lg border border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="all">Tüm Durumlar</option>
          <option value="success">Başarılı</option>
          <option value="failed">Başarısız</option>
        </select>
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden shadow-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-700/50 text-gray-300 text-sm uppercase tracking-wider border-b border-gray-600">
              <th className="p-4">Yön</th>
              <th className="p-4">Kişi / Numara</th>
              <th className="p-4">Konu / Özet</th>
              <th className="p-4">Tarih</th>
              <th className="p-4">Süre</th>
              <th className="p-4">Durum</th>
              <th className="p-4 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {isLoading ? (
              <tr><td colSpan={7} className="p-8 text-center text-gray-400">Yükleniyor...</td></tr>
            ) : filteredLogs.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-gray-400">Kayıt bulunamadı.</td></tr>
            ) : (
              filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-gray-700/30 transition-colors">
                  <td className="p-4">
                    {getDirectionIcon(log)}
                  </td>
                  <td className="p-4">
                    <div className="font-medium text-white">
                        {log.patientReport?.lead?.name || log.customer_number || 'Gizli Numara'}
                    </div>
                    <div className="text-xs text-gray-500">
                        {log.patientReport?.lead?.phone || ''}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="text-sm text-gray-300 max-w-xs truncate">
                        {log.patientReport ? log.patientReport.report_name : (log.summary || 'Özet yok')}
                    </div>
                  </td>
                  <td className="p-4 text-sm text-gray-300">
                    {new Date(log.created_at).toLocaleDateString('tr-TR')} <br/>
                    <span className="text-xs text-gray-500">{new Date(log.created_at).toLocaleTimeString('tr-TR', {hour:'2-digit', minute:'2-digit'})}</span>
                  </td>
                  <td className="p-4 text-sm font-mono text-gray-300">
                    {log.duration_minutes > 0 ? `${Number(log.duration_minutes).toFixed(2)} dk` : '0.00 dk'}
                  </td>
                  <td className="p-4">
                    {renderStatusBadge(log.status)}
                  </td>
                  <td className="p-4 text-right">
                    <Link 
                        to={`/dashboard/calls/${log.id}`}
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                        <FileText className="w-4 h-4" /> Detay
                    </Link>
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