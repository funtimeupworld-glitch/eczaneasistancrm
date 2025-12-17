// src/components/CampaignsPage.tsx

import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Loader, AlertCircle, Send, Plus, Edit, Trash, Sparkles, UserCheck, Users, Play, BarChart3 } from 'lucide-react';

interface Campaign { 
  id: number; 
  name: string;
  vapi_assistant_id: string;
  campaign_text: string;
  subject: string | null;
  scheduled_at: string | null;
  status: string; 
}

interface Lead {
  id: number;
  name: string;
  phone: string;
}
interface Category {
  id: number;
  name: string;
}

interface CampaignReportData {
  id: number; 
  status: string; 
  failure_reason: string | null;
  duration_minutes: number;
  updated_at: string;
  lead: {
    id: number;
    name: string;
    phone: string;
  };
}

interface VapiAssistant {
  id: string; 
  name: string;
}


const defaultFormData = { 
  name: '', 
  vapi_assistant_id: '', 
  campaign_text: '', 
  subject: '', 
  scheduled_at: '' 
};

export function CampaignsPage() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
    const [formData, setFormData] = useState(defaultFormData);
    const [isSaving, setIsSaving] = useState(false);

    const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);
    const [leadsToSelect, setLeadsToSelect] = useState<Lead[]>([]);
    const [isLoadingLeads, setIsLoadingLeads] = useState(false);
    const [selectedLeadIds, setSelectedLeadIds] = useState<Set<number>>(new Set());

    const [startingCampaignId, setStartingCampaignId] = useState<number | null>(null);
    
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedCampaignReport, setSelectedCampaignReport] = useState<Campaign | null>(null);
    const [reportData, setReportData] = useState<CampaignReportData[]>([]);
    const [isLoadingReport, setIsLoadingReport] = useState(false);

    const [assistants, setAssistants] = useState<VapiAssistant[]>([]);
    const [isLoadingAssistants, setIsLoadingAssistants] = useState(false);

    // --- YENİ EKLENDİ: "Düzenle" modalının müşteri listesini yükleme durumu ---
    const [isLoadingModalLeads, setIsLoadingModalLeads] = useState(false);
    // --- BİTİŞ ---


    const fetchCampaigns = async () => {
        setIsLoading(true);
        try {
            const res = await axios.get('/api/campaigns');
            setCampaigns(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Kampanyalar yüklenemedi:", err);
        } finally {
            setIsLoading(false);
        }
    };
    const fetchCategories = async () => {
        try {
            const res = await axios.get('/api/categories');
            setCategories(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Kategoriler yüklenemedi:", err);
        }
    };

    const fetchAssistants = async () => {
        setIsLoadingAssistants(true);
        try {
            const res = await axios.get('/api/vapi/assistants');
            if (res.data && Array.isArray(res.data.data)) {
                setAssistants(res.data.data);
            } else {
                setAssistants([]);
            }
        } catch (err) {
            console.error("Vapi asistanları yüklenemedi:", err);
            setAssistants([]);
        } finally {
            setIsLoadingAssistants(false);
        }
    };

    useEffect(() => { 
        fetchCampaigns(); 
        fetchCategories();
        fetchAssistants(); 
    }, []);

    // --- GÜNCELLEME: "Düzenle" Modalı açma fonksiyonu ---
    const handleOpenModal = async (campaign: Campaign | null = null) => {
        setEditingCampaign(campaign);
        setIsModalOpen(true); // Modalı hemen aç
        
        if (campaign) {
            // 1. Form verilerini doldur
            setFormData({ 
                name: campaign.name, 
                vapi_assistant_id: campaign.vapi_assistant_id, 
                campaign_text: campaign.campaign_text,
                subject: campaign.subject || '',
                scheduled_at: campaign.scheduled_at ? campaign.scheduled_at.substring(0, 16) : '' 
            });
            
            // 2. Müşteri listesini yüklemeye başla
            setIsLoadingModalLeads(true);
            setSelectedLeadIds(new Set()); 
            setLeadsToSelect([]);
            
            try {
                // 3. Yeni API rotasından mevcut müşteri ID'lerini çek
                const res = await axios.get(`/api/campaigns/${campaign.id}/lead-ids`);
                if (res.data && res.data.lead_ids) {
                    setSelectedLeadIds(new Set(res.data.lead_ids));
                }
            } catch (err) {
                console.error("Mevcut lead ID'leri çekilemedi:", err);
                alert("Uyarı: Kampanyaya kayıtlı müşteriler çekilemedi.");
            } finally {
                setIsLoadingModalLeads(false);
            }

        } else {
            // "Yeni Kampanya" ise her şeyi sıfırla
            setFormData(defaultFormData);
            setSelectedLeadIds(new Set());
            setLeadsToSelect([]);
        }
    };
    // --- GÜNCELLEME BİTTİ ---

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        const payload = { ...formData, lead_ids: Array.from(selectedLeadIds) };
        try {
            if (editingCampaign) {
                await axios.put(`/api/campaigns/${editingCampaign.id}`, payload);
            } else {
                await axios.post('/api/campaigns', payload);
            }
            await fetchCampaigns();
            setIsModalOpen(false);
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || err.response?.data?.message || 'İşlem başarısız.';
            alert('Hata: ' + errorMsg);
        } finally {
            setIsSaving(false);
        }
    };
    const handleDelete = async (id: number) => {
        if(!confirm('Bu kampanyayı ve ilgili tüm raporlarını silmek istiyor musunuz? (Müşteriler silinmez)')) return;
        try {
            await axios.delete(`/api/campaigns/${id}`);
            setCampaigns(campaigns.filter(c => c.id !== id));
        } catch (err) { alert('Silinemedi'); }
    };

    const handleGeneratePrompt = async () => {
        if (!formData.subject) { alert("Lütfen önce bir 'Konu' giriniz."); return; }
        setIsGeneratingPrompt(true);
        try {
            const res = await axios.post('/api/generate-prompt', { subject: formData.subject, campaign_name: formData.name });
            if (res.data && res.data.prompt) {
                setFormData({...formData, campaign_text: res.data.prompt});
            }
        } catch (err) {
            console.error("Prompt oluşturulamadı:", err);
            alert("Prompt oluşturulurken hata oluştu.");
        } finally {
            setIsGeneratingPrompt(false);
        }
    };

    // --- GÜNCELLEME: Kategori değiştirme fonksiyonu ---
    const handleCategoryChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const categoryId = e.target.value;
        setIsLoadingLeads(true);
        setLeadsToSelect([]); // Önceki listeyi temizle

        // 'all' veya boş seçilirse '/api/leads' (tüm müşteriler)
        // Belirli bir ID seçilirse '/api/leads?category_id=...'
        const fetchUrl = (categoryId === 'all' || !categoryId) 
            ? '/api/leads' 
            : `/api/leads?category_id=${categoryId}`;
            
        try {
            const res = await axios.get(fetchUrl);
            setLeadsToSelect(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Müşteriler yüklenemedi:", err);
        } finally {
            setIsLoadingLeads(false);
        }
    };
    // --- GÜNCELLEME BİTTİ ---

    const handleLeadSelect = (leadId: number) => {
        setSelectedLeadIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(leadId)) { newSet.delete(leadId); } else { newSet.add(leadId); }
            return newSet;
        });
    };
    const handleSelectAllLeads = () => {
        if (selectedLeadIds.size === leadsToSelect.length) {
            setSelectedLeadIds(new Set());
        } else {
            setSelectedLeadIds(new Set(leadsToSelect.map(lead => lead.id)));
        }
    };
    
    const handleStartCampaign = async (id: number) => {
        if (!confirm('Kampanyayı başlatmak istediğinizden emin misiniz? Bu işlem, seçilen tüm müşteriler için arama kuyruğunu başlatacaktır.')) return;
        setStartingCampaignId(id);
        try {
            // 'start' rotası (web.php) 'campaign_leads' tablosunu günceller
            await axios.post(`/api/campaigns/${id}/start`);
            await fetchCampaigns();
            alert('Kampanya başarıyla başlatıldı! Aramalar kuyruğa alındı.');
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || "Kampanya başlatılırken bir hata oluştu.";
            alert(errorMsg);
        } finally {
            setStartingCampaignId(null);
        }
    };

    const renderStatusBadge = (status: string) => {
        const styles: { [key: string]: string } = {
            draft: 'bg-yellow-600 text-yellow-100',
            processing: 'bg-blue-600 text-blue-100 animate-pulse',
            completed: 'bg-green-600 text-green-100',
            failed: 'bg-red-600 text-red-100',
        };
        const text: { [key: string]: string } = {
            draft: 'Taslak',
            processing: 'İşleniyor',
            completed: 'Tamamlandı',
            failed: 'Hata',
        };
        const style = styles[status] || 'bg-gray-500 text-gray-100';
        const statusText = text[status] || status;
        return ( <span className={`px-2 py-1 text-xs font-bold rounded-full ${style}`}> {statusText} </span> );
    };

    const handleOpenReportModal = async (campaign: Campaign) => {
      setSelectedCampaignReport(campaign);
      setIsReportModalOpen(true);
      setIsLoadingReport(true);
      try {
        const res = await axios.get(`/api/campaigns/${campaign.id}/report`);
        setReportData(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Rapor yüklenemedi:", err);
        alert("Rapor verisi çekilirken bir hata oluştu."); 
      } finally {
        setIsLoadingReport(false);
      }
    };

    const handleCloseReportModal = () => {
      setIsReportModalOpen(false);
      setSelectedCampaignReport(null);
      setReportData([]);
    };

    const renderCallStatusBadge = (status: string) => {
        const styles: { [key: string]: string } = {
            pending: 'bg-gray-500 text-gray-100',
            processing: 'bg-blue-500 text-blue-100 animate-pulse',
            success: 'bg-green-600 text-green-100',
            'no-answer': 'bg-yellow-600 text-yellow-100',
            failed: 'bg-red-600 text-red-100',
        };
        const text: { [key: string]: string } = {
            pending: 'Beklemede',
            processing: 'İşleniyor',
            success: 'Başarılı',
            'no-answer': 'Cevap Yok',
            failed: 'Hata',
        };
        const style = styles[status] || 'bg-gray-500 text-gray-100';
        const statusText = text[status] || status;
        return ( <span className={`px-2 py-1 text-xs font-bold rounded-full ${style}`}> {statusText} </span> );
    };

    const reportSummary = useMemo(() => {
        if (!reportData || reportData.length === 0) {
            return { total: 0, success: 0, noAnswer: 0, failed: 0, pending: 0 };
        }
        return {
            total: reportData.length,
            success: reportData.filter(r => r.status === 'success').length,
            noAnswer: reportData.filter(r => r.status === 'no-answer').length,
            failed: reportData.filter(r => r.status === 'failed').length,
            pending: reportData.filter(r => r.status === 'pending' || r.status === 'processing').length,
        };
    }, [reportData]);


    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold flex items-center gap-3"><Send className="w-7 h-7" /> Kampanya Yöneticisi</h1>
                <Link 
                    to="/dashboard/campaigns/create"
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                    <Plus className="w-5 h-5" /> Yeni Kampanya
                </Link>
            </div>

            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Kampanya Adı</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Konu</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Durum</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Planlama</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Asistan ID</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">İşlemler</th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-700">
                        {isLoading ? (
                             <tr><td colSpan={6} className="text-center p-8"><Loader className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                        ) : campaigns.length === 0 ? (
                             <tr><td colSpan={6} className="text-center p-8 text-gray-400">Henüz kampanya oluşturulmamış.</td></tr>
                        ) : campaigns.map((c) => (
                            <tr key={c.id} className="hover:bg-gray-700/50">
                                <td className="px-6 py-4 text-white font-medium">{c.name}</td>
                                <td className="px-6 py-4 text-gray-300">{c.subject || '-'}</td>
                                <td className="px-6 py-4"> {renderStatusBadge(c.status)} </td>
                                <td className="px-6 py-4 text-gray-300">{c.scheduled_at ? new Date(c.scheduled_at).toLocaleString('tr-TR') : '-'}</td>
                                <td className="px-6 py-4 text-gray-300">{c.vapi_assistant_id || '-'}</td>
                                
                                <td className="px-6 py-4 text-right space-x-3">
                                    
                                    {c.status !== 'draft' && (
                                        <button
                                            onClick={() => handleOpenReportModal(c)}
                                            className="text-cyan-400 hover:text-cyan-300"
                                            title="Raporu Görüntüle"
                                        >
                                            <BarChart3 className="w-4 h-4" />
                                        </button>
                                    )}

                                    {c.status === 'draft' && (
                                        <button 
                                            onClick={() => handleStartCampaign(c.id)}
                                            disabled={startingCampaignId === c.id}
                                            className="text-green-400 hover:text-green-300 disabled:opacity-50"
                                            title="Kampanyayı Başlat"
                                        >
                                            {startingCampaignId === c.id ? <Loader className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                                        </button>
                                    )}

                                    {c.status === 'draft' && (
                                      <button onClick={() => handleOpenModal(c)} className="text-yellow-400 hover:text-yellow-300" title="Düzenle">
                                          <Edit className="w-4 h-4" />
                                      </button>
                                    )}

                                    <button onClick={() => handleDelete(c.id)} className="text-red-500 hover:text-red-400" title="Sil">
                                        <Trash className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* --- Yeni Kampanya / Düzenleme Modalı (GÜNCELLENDİ) --- */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setIsModalOpen(false)}>
                     <div className="bg-gray-800 p-6 rounded-xl w-full max-w-2xl border border-gray-700 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                        <h3 className="text-xl font-bold mb-6">{editingCampaign ? 'Kampanyayı Düzenle' : 'Yeni Kampanya Oluştur'}</h3>
                        <form onSubmit={handleSave} className="space-y-4">
                            {/* ... (Formun üst kısmı aynı) ... */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <input placeholder="Kampanya Adı (örn: Bayram İndirimi)" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" required />
                                <input placeholder="Kampanya Konusu (örn: Yeni ürün tanıtımı)" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" />
                                
                                <select 
                                    name="vapi_assistant_id"
                                    value={formData.vapi_assistant_id} 
                                    onChange={e => setFormData({...formData, vapi_assistant_id: e.target.value})} 
                                    className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600"
                                    disabled={isLoadingAssistants}
                                >
                                    <option value="">{isLoadingAssistants ? "Asistanlar yükleniyor..." : "Vapi Asistanı Seçin..."}</option>
                                    {assistants.map(assistant => (
                                        <option key={assistant.id} value={assistant.id}>
                                            {assistant.name}
                                        </option>
                                    ))}
                                </select>
                                
                                <input type="datetime-local" value={formData.scheduled_at} onChange={e => setFormData({...formData, scheduled_at: e.target.value})} className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" />
                            </div>
                            <div className="relative">
                                <textarea 
                                    placeholder="Yapay zeka için prompt metni (Eğer boş bırakılırsa, Asistan varsayılan prompt'u kullanır)" 
                                    value={formData.campaign_text} 
                                    onChange={e => setFormData({...formData, campaign_text: e.target.value})} 
                                    className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" 
                                    rows={5} 
                                />
                                <button 
                                    type="button"
                                    onClick={handleGeneratePrompt}
                                    disabled={isGeneratingPrompt}
                                    className="absolute bottom-3 right-3 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-1 px-3 rounded-md"
                                >
                                    {isGeneratingPrompt ? <Loader className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                    Oluştur
                                </button>
                            </div>

                            {/* --- Müşteri Seçimi Bölümü (GÜNCELLENDİ) --- */}
                            <div className="bg-gray-700/50 p-4 rounded-lg border border-gray-600">
                                <h4 className="text-lg font-semibold mb-3 flex items-center gap-2"><Users className="w-5 h-5" /> Müşteri Seçimi</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <select 
                                        onChange={handleCategoryChange}
                                        className="w-full p-3 rounded bg-gray-600 text-white border border-gray-500"
                                    >
                                        {/* GÜNCELLEME: "Tüm Müşteriler" seçeneği eklendi */}
                                        <option value="all">Tüm Müşteriler</option>
                                        {categories.map(category => (
                                            <option key={category.id} value={category.id}>{category.name}</option>
                                        ))}
                                    </select>
                                    <button 
                                        type="button"
                                        disabled={leadsToSelect.length === 0}
                                        onClick={handleSelectAllLeads}
                                        className="p-3 rounded bg-gray-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                                    >
                                        <UserCheck className="w-5 h-5" />
                                        {selectedLeadIds.size === leadsToSelect.length && leadsToSelect.length > 0 ? 'Tüm Seçimi Kaldır' : 'Tümünü Seç'}
                                    </button>
                                </div>
                                
                                {/* GÜNCELLEME: Yükleme (Loading) durumu eklendi */}
                                <div className="mt-4 max-h-48 overflow-y-auto bg-gray-900/50 rounded-md p-2 space-y-2">
                                    {(isLoadingLeads || isLoadingModalLeads) ? (
                                        <div className="flex justify-center p-4"><Loader className="w-5 h-5 animate-spin" /></div>
                                    ) : leadsToSelect.length === 0 ? (
                                        <div className="text-center text-gray-400 p-4 text-sm">Bu kategoride müşteri bulunamadı veya kategori seçilmedi.</div>
                                    ) : (
                                        leadsToSelect.map(lead => (
                                            <label key={lead.id} className="flex items-center gap-3 p-2 rounded hover:bg-gray-700 cursor-pointer">
                                                <input 
                                                    type="checkbox"
                                                    // "selectedLeadIds" set'inde olup olmadığını kontrol et
                                                    checked={selectedLeadIds.has(lead.id)}
                                                    onChange={() => handleLeadSelect(lead.id)}
                                                    className="w-5 h-5 rounded bg-gray-600 border-gray-500 text-blue-500 focus:ring-blue-600"
                                                />
                                                <span className="text-white">{lead.name}</span>
                                                <span className="text-gray-400 text-sm ml-auto">{lead.phone}</span>
                                            </label>
                                        ))
                                    )}
                                </div>
                                {/* --- GÜNCELLEME BİTTİ --- */}

                                <div className="text-right text-sm mt-2 text-gray-300 font-medium">
                                    Toplam {selectedLeadIds.size} müşteri seçildi.
                                </div>
                            </div>
                            {/* --- BİTİŞ --- */}

                            <div className="flex justify-end gap-2 pt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 rounded bg-gray-600 hover:bg-gray-500 font-medium">İptal</button>
                                <button type="submit" disabled={isSaving} className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50">
                                    {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* --- Raporlama Modalı (Değişiklik yok) --- */}
            {isReportModalOpen && selectedCampaignReport && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={handleCloseReportModal}>
                    <div className="bg-gray-800 p-6 rounded-xl w-full max-w-3xl border border-gray-700 max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                        <h3 className="text-xl font-bold mb-1 text-white">Rapor: <span className="text-blue-400">{selectedCampaignReport.name}</span></h3>
                        <p className="text-sm text-gray-400 mb-4">Konu: {selectedCampaignReport.subject || 'Belirtilmemiş'}</p>

                        {isLoadingReport ? (
                            <div className="flex justify-center items-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-400" /></div>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                                    <div className="bg-gray-700 p-3 rounded-lg text-center">
                                        <div className="text-2xl font-bold text-white">{reportSummary.total}</div>
                                        <div className="text-xs text-gray-300 uppercase">Toplam</div>
                                    </div>
                                    <div className="bg-green-800/50 p-3 rounded-lg text-center">
                                        <div className="text-2xl font-bold text-green-400">{reportSummary.success}</div>
                                        <div className="text-xs text-green-300 uppercase">Başarılı</div>
                                    </div>
                                    <div className="bg-yellow-800/50 p-3 rounded-lg text-center">
                                        <div className="text-2xl font-bold text-yellow-400">{reportSummary.noAnswer}</div>
                                        <div className="text-xs text-yellow-300 uppercase">Cevapsız</div>
                                    </div>
                                    <div className="bg-red-800/50 p-3 rounded-lg text-center">
                                        <div className="text-2xl font-bold text-red-400">{reportSummary.failed}</div>
                                        <div className="text-xs text-red-300 uppercase">Hatalı</div>
                                    </div>
                                </div>
                                
                                <div className="flex-1 overflow-y-auto bg-gray-900/50 rounded-lg border border-gray-700">
                                    <table className="min-w-full divide-y divide-gray-700">
                                        <thead className="bg-gray-700/50 sticky top-0">
                                            <tr>
                                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300 uppercase">Müşteri</th>
                                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300 uppercase">Durum</th>
                                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300 uppercase">Detay (Hata Nedeni)</th>
                                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-300 uppercase">Süre (dk)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-700">
                                            {reportData.length === 0 ? (
                                                <tr><td colSpan={4} className="p-6 text-center text-gray-400">Rapor verisi bulunamadı.</td></tr>
                                            ) : reportData.map(report => (
                                                <tr key={report.id} className="hover:bg-gray-700/50">
                                                    <td className="px-4 py-3 text-white">{report.lead?.name || 'Silinmiş Müşteri'}</td>
                                                    <td className="px-4 py-3">{renderCallStatusBadge(report.status)}</td>
                                                    <td className="px-4 py-3 text-gray-400 text-sm">{report.failure_reason || '-'}</td>
                                                    <td className="px-4 py-3 text-gray-300">{report.duration_minutes ? report.duration_minutes.toFixed(2) : '0.00'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex justify-end pt-4">
                                    <button type="button" onClick={handleCloseReportModal} className="px-5 py-2 rounded bg-gray-600 hover:bg-gray-500 font-medium">Kapat</button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

        </div>
    );
}