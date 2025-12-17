// src/components/CampaignCreatePage.tsx

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
// YENİ: 'Sparkles' (Yapay Zeka) ikonu eklendi
import { ArrowLeft, Send, Loader, AlertCircle, Bot, Users, Filter, Sparkles } from 'lucide-react';

// Tipleri tanımlayalım
interface Assistant {
  id: string;
  name: string;
}

interface Category {
  id: number;
  name: string;
}

interface Lead {
  id: number;
  name: string;
  phone: string | null;
  categories: Category[];
}

interface ValidationErrors {
  name?: string[];
  subject?: string[];
  vapi_assistant_id?: string[];
  campaign_text?: string[];
  scheduled_at?: string[];
  lead_ids?: string[];
}

export function CampaignCreatePage() {
  // Form verileri
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    vapi_assistant_id: '',
    campaign_text: '',
    scheduled_at: '',
    lead_ids: [] as number[], 
  });

  // API'den çekilecek veriler
  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all'); 
  
  // Arayüz durumları
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  // YENİ: Yapay zeka butonu için state eklendi
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  // --- BİTİŞ ---
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  
  const navigate = useNavigate();

  // 1. Gerekli verileri (Asistanlar, Müşteriler VE KATEGORİLER) API'den çek
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [assistantResponse, leadsResponse, categoriesResponse] = await Promise.all([
          axios.get('/api/vapi/assistants'),
          axios.get('/api/leads'), 
          axios.get('/api/categories')
        ]);

        // GÜNCELLEME: Asistanları işle (API'den { data: [...] } olarak gelir)
        // Settings.tsx'teki doğru mantık buraya kopyalandı.
        if (assistantResponse.data && Array.isArray(assistantResponse.data.data)) {
          const assistantsData = assistantResponse.data.data;
          setAssistants(assistantsData);
          if (assistantsData.length > 0) {
            setFormData(prev => ({ ...prev, vapi_assistant_id: assistantsData[0].id }));
          }
        } else if (Array.isArray(assistantResponse.data)) {
            // Eski (array) formatı için yedek kontrol (Eğer API {data:..} değil de [...] dönerse)
            setAssistants(assistantResponse.data);
            if (assistantResponse.data.length > 0) {
              setFormData(prev => ({ ...prev, vapi_assistant_id: assistantResponse.data[0].id }));
            }
        }
        // --- GÜNCELLEME BİTTİ ---
        
        if (Array.isArray(leadsResponse.data)) {
          setLeads(leadsResponse.data);
        }

        if (Array.isArray(categoriesResponse.data)) {
          setAllCategories(categoriesResponse.data);
        }

      } catch (err: any) {
        console.error("Veri çekilemedi:", err);
        setError("Asistan, Müşteri veya Kategori listesi yüklenirken bir hata oluştu.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);
  
  // YENİ: Yapay Zeka ile Metin Oluşturma Fonksiyonu
  const handleGeneratePrompt = async () => {
    if (!formData.subject) {
      alert("Lütfen önce bir 'Kampanya Konusu' giriniz. Yapay zeka bu konuyu baz alacaktır.");
      return;
    }
    setIsGeneratingPrompt(true);
    try {
      const res = await axios.post('/api/generate-prompt', { 
        subject: formData.subject, 
        campaign_name: formData.name || 'bu kampanya' 
      });
      if (res.data && res.data.prompt) {
        setFormData(prev => ({ ...prev, campaign_text: res.data.prompt }));
      }
    } catch (err) {
      console.error("Prompt oluşturulamadı:", err);
      alert("Yapay zeka ile metin oluşturulurken bir hata oluştu.");
    } finally {
      setIsGeneratingPrompt(false);
    }
  };
  // --- BİTİŞ ---

  // Form alanlarındaki değişiklikleri state'e yansıt
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (validationErrors[name as keyof ValidationErrors]) {
      setValidationErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  // Müşteri Listesini Kategoriye Göre Filtrele
  const filteredLeads = leads.filter(lead => {
    if (selectedCategoryId === 'all') {
      return true;
    }
    return lead.categories.some(cat => cat.id === parseInt(selectedCategoryId, 10));
  });

  // Müşteri (lead) seçimi için checkbox yönetimi
  const handleLeadCheckboxChange = (leadId: number) => {
    setFormData(prev => {
      const newLeadIds = prev.lead_ids.includes(leadId)
        ? prev.lead_ids.filter(id => id !== leadId)
        : [...prev.lead_ids, leadId]; 
      
      if (validationErrors.lead_ids) {
        setValidationErrors(prev => ({ ...prev, lead_ids: undefined }));
      }
      return { ...prev, lead_ids: newLeadIds };
    });
  };

  // "Tümünü Seç" artık sadece FİLTRELENMİŞ olanları seçer
  const handleSelectAllLeads = () => {
    const filteredLeadIds = filteredLeads.map(l => l.id);
    const allFilteredSelected = filteredLeadIds.length > 0 && filteredLeadIds.every(id => formData.lead_ids.includes(id));

    setFormData(prev => {
      if (allFilteredSelected) {
        // Hepsi seçiliyse, SADECE filtrelenmiş olanları kaldır
        const newLeadIds = prev.lead_ids.filter(id => !filteredLeadIds.includes(id));
        return { ...prev, lead_ids: newLeadIds };
      } else {
        // Hepsi seçili değilse, SADECE filtrelenmiş olanları ekle (mevcut seçimleri koruyarak)
        const newLeadIds = [...new Set([...prev.lead_ids, ...filteredLeadIds])];
        return { ...prev, lead_ids: newLeadIds };
      }
    });
  };

  // Formu gönderme
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setValidationErrors({});

    try {
      await axios.post('/api/campaigns', formData);
      alert('Kampanya başarıyla oluşturuldu!');
      navigate('/dashboard/campaigns'); 
    } catch (err: any) {
      if (err.response && err.response.status === 422) {
        setError("Formda hatalar var. Lütfen kırmızı ile işaretli alanları düzeltin.");
        setValidationErrors(err.response.data.errors);
      } else {
        setError(err.response?.data?.message || 'Kampanya oluşturulurken bir hata oluştu.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Validasyon hatası varsa helper
  const getError = (field: keyof ValidationErrors) => {
    return validationErrors[field] ? (
      <p className="text-red-400 text-sm mt-1">{validationErrors[field]![0]}</p>
    ) : null;
  };

  return (
    <div>
      <Link 
        to="/dashboard/campaigns"
        className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Tüm Kampanyalara Geri Dön
      </Link>
      
      <h1 className="text-3xl font-bold mb-8">Yeni Kampanya Oluştur</h1>

      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg flex items-start gap-3 mb-6">
          <AlertCircle className="w-6 h-6 flex-shrink-0 mt-1" />
          <p className="font-mono text-sm break-all">{error}</p>
        </div>
      )}
      
      {isLoading ? (
          <div className="flex items-center justify-center h-64 text-gray-400">
            <Loader className="w-8 h-8 animate-spin mr-3" />
            Form verileri yükleniyor...
          </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Sol Sütun - Kampanya Bilgileri */}
            <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 space-y-6">
              <h2 className="text-xl font-semibold text-white">Kampanya Detayları</h2>
              
              {/* Kampanya Adı */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-300">Kampanya Adı</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full mt-1 p-2 bg-gray-700 border border-gray-600 rounded"
                />
                {getError('name')}
              </div>

              {/* Kampanya Konusu */}
              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-gray-300">Kampanya Konusu</label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  className="w-full mt-1 p-2 bg-gray-700 border border-gray-600 rounded"
                />
                {getError('subject')}
              </div>

              {/* Asistan Seçimi */}
              <div>
                <label htmlFor="vapi_assistant_id" className="block text-sm font-medium text-gray-300">Kullanılacak Sesli Asistan</label>
                <select
                  id="vapi_assistant_id"
                  name="vapi_assistant_id"
                  value={formData.vapi_assistant_id}
                  onChange={handleInputChange}
                  className="w-full mt-1 p-2 bg-gray-700 border border-gray-600 rounded"
                  disabled={assistants.length === 0}
                >
                  {/* GÜNCELLEME: Yüklenme mantığı düzeltildi */}
                  {assistants.length === 0 ? (
                    <option value="">Asistan bulunamadı</option>
                  ) : (
                    assistants.map(a => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))
                  )}
                  {/* --- BİTİŞ --- */}
                </select>
                {getError('vapi_assistant_id')}
              </div>

              {/* Planlanma Zamanı */}
              <div>
                <label htmlFor="scheduled_at" className="block text-sm font-medium text-gray-300">Planlanma Zamanı</label>
                <input
                  type="datetime-local"
                  id="scheduled_at"
                  name="scheduled_at"
                  value={formData.scheduled_at}
                  onChange={handleInputChange}
                  className="w-full mt-1 p-2 bg-gray-700 border border-gray-600 rounded text-white"
                />
                {getError('scheduled_at')}
              </div>

              {/* GÜNCELLEME: Kampanya Metni (Yapay Zeka Butonu Eklendi) */}
              <div className="relative">
                <label htmlFor="campaign_text" className="block text-sm font-medium text-gray-300">Kampanya Metni (Asistanın Okuyacağı Metin)</label>
                <textarea
                  id="campaign_text"
                  name="campaign_text"
                  rows={5}
                  value={formData.campaign_text}
                  onChange={handleInputChange}
                  className="w-full mt-1 p-2 bg-gray-700 border border-gray-600 rounded"
                  placeholder="Asistanın okuyacağı metni buraya yazın veya konuyu girip 'Oluştur' butonuna basın..."
                />
                {/* YENİ: Yapay Zeka Butonu */}
                <button
                    type="button"
                    onClick={handleGeneratePrompt}
                    disabled={isGeneratingPrompt || !formData.subject}
                    className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-1 px-2 rounded-md transition-colors disabled:opacity-50"
                    title={!formData.subject ? 'Metin oluşturmak için önce bir Konu girmelisiniz' : 'Yapay Zeka ile Metin Oluştur'}
                >
                    {isGeneratingPrompt ? <Loader className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Oluştur
                </button>
                {/* --- BİTİŞ --- */}
                {getError('campaign_text')}
              </div>
              {/* --- GÜNCELLEME BİTTİ --- */}

            </div>
            
            {/* Sağ Sütun - Müşteri Seçimi */}
            <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Müşteri Listesi</h2>
                <button
                  type="button"
                  onClick={handleSelectAllLeads}
                  className="text-sm text-blue-400 hover:text-blue-300"
                  disabled={leads.length === 0}
                >
                  Filtrelenenleri Seç/Bırak
                </button>
              </div>
              {getError('lead_ids')}

              {/* KATEGORİ FİLTRESİ */}
              <div className="relative mb-4">
                  <label htmlFor="category_filter" className="sr-only">Kategoriye Göre Filtrele</label>
                  <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <select 
                    id="category_filter"
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                    className="w-full pl-10 p-2 bg-gray-700 border border-gray-600 rounded text-white"
                  >
                    <option value="all">Tüm Kategoriler</option>
                    {allCategories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
              </div>
              {/* BİTİŞ */}

              {leads.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-gray-400">
                    <Users className="w-5 h-5 mr-2" /> Henüz hiç müşteri eklenmemiş.
                  </div>
              ) : (
                <div className="flex-1 overflow-y-auto max-h-96 space-y-2 pr-2">
                  {/* 'leads' yerine 'filteredLeads' kullanılıyor */}
                  {filteredLeads.length === 0 ? (
                      <p className="text-gray-400 text-center py-4">Bu kategoride müşteri bulunamadı.</p>
                  ) : (
                    filteredLeads.map(lead => (
                      <label 
                        key={lead.id}
                        className="flex items-center p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          className="w-5 h-5 text-blue-600 bg-gray-800 border-gray-500 rounded focus:ring-blue-500"
                          checked={formData.lead_ids.includes(lead.id)}
                          onChange={() => handleLeadCheckboxChange(lead.id)}
                        />
                        <span className="ml-3 text-white">{lead.name}</span>
                        <span className="ml-auto text-gray-400 text-sm">{lead.phone}</span>
                      </label>
                    ))
                  )}
                  {/* BİTİŞ */}
                </div>
              )}
            </div>
          </div>

          {/* Gönderme Butonu */}
          <div className="flex justify-end pt-6 border-t border-gray-700">
            <button
              type="submit"
              disabled={isSaving || isLoading}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded transition duration-200 disabled:opacity-50"
            >
              {isSaving ? <Loader className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              {isSaving ? 'Kaydediliyor...' : 'Kampanyayı Oluştur ve Planla'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}