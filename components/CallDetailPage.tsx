import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle, Loader, ArrowLeft, User, Bot, FileText, Headphones, Calendar, Phone, Clock, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface CallLogDetail {
  id: number;
  customer_number: string | null;
  status: string;
  transcript: string | null;
  summary: string | null;
  duration_minutes: number;
  direction: 'Gelen' | 'Giden' | null;
  created_at: string;
  recording_url: string | null;
  patientReport?: {
    report_name: string;
    lead?: {
      name: string;
      phone: string;
    }
  };
}

// export function kullanarak main.tsx'teki importu karşılıyoruz
export function CallDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [call, setCall] = useState<CallLogDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCallDetail = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        setError(null);
        const response = await axios.get(`/api/reports/logs/${id}`);
        setCall(response.data);
      } catch (err: any) {
        console.error(err);
        setError('Görüşme detayı alınamadı.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchCallDetail();
  }, [id]);

  const getTitle = () => {
      if (!call) return 'Detay';
      if (call.patientReport?.lead) return call.patientReport.lead.name;
      return call.customer_number || 'Bilinmeyen Numara';
  };

  const getPhoneNumber = () => {
      if (!call) return '-';
      return call.patientReport?.lead?.phone || call.customer_number || 'Numara Yok';
  };

  const renderTranscript = () => {
      if (!call?.transcript) return <p className="text-gray-500 italic">Konuşma metni bulunamadı.</p>;

      const lines = call.transcript.split('\n');

      return (
          <div className="space-y-4">
              {lines.map((line, idx) => {
                  const isAi = line.startsWith('AI:') || line.startsWith('Assistant:') || line.startsWith('model:');
                  const cleanText = line.replace(/^(AI:|User:|Assistant:|model:|user:)/i, '').trim();
                  
                  if (!cleanText) return null;

                  return (
                      <div key={idx} className={`flex gap-3 ${isAi ? 'justify-start' : 'justify-end'}`}>
                          {isAi && (
                              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                                  <Bot className="w-4 h-4 text-white" />
                              </div>
                          )}
                          <div className={`p-3 rounded-xl max-w-[80%] text-sm ${isAi ? 'bg-blue-900/30 text-blue-100' : 'bg-gray-700 text-white'}`}>
                              <p>{cleanText}</p>
                          </div>
                          {!isAi && (
                              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                                  <User className="w-4 h-4 text-white" />
                              </div>
                          )}
                      </div>
                  );
              })}
          </div>
      );
  };

  if (isLoading) return <div className="flex justify-center h-64 items-center"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;
  if (error) return <div className="bg-red-900/50 text-red-300 p-4 rounded-lg flex gap-3"><AlertCircle /> {error}</div>;
  if (!call) return <p>Veri bulunamadı.</p>;

  return (
    <div className="max-w-5xl mx-auto p-4">
      <Link to="/dashboard/calls" className="flex items-center gap-2 text-sm text-blue-400 mb-6 hover:underline">
        <ArrowLeft className="w-4 h-4" /> Listeye Dön
      </Link>

      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <div className="flex items-center gap-3 mb-2">
                    {call.direction === 'Giden' ? (
                        <span className="bg-blue-900/50 text-blue-400 px-2 py-0.5 rounded text-xs border border-blue-800 flex items-center gap-1">
                            <ArrowUpRight className="w-3 h-3"/> Giden
                        </span>
                    ) : (
                        <span className="bg-green-900/50 text-green-400 px-2 py-0.5 rounded text-xs border border-green-800 flex items-center gap-1">
                            <ArrowDownLeft className="w-3 h-3"/> Gelen
                        </span>
                    )}
                    <h1 className="text-3xl font-bold text-white">{getTitle()}</h1>
                </div>
                
                <div className="flex items-center gap-4 text-gray-400 text-sm">
                    <span className="flex items-center gap-1"><Phone className="w-4 h-4"/> {getPhoneNumber()}</span>
                    <span className="flex items-center gap-1"><Calendar className="w-4 h-4"/> {new Date(call.created_at).toLocaleString('tr-TR')}</span>
                    <span className="flex items-center gap-1"><Clock className="w-4 h-4"/> {call.duration_minutes ? Number(call.duration_minutes).toFixed(2) : '0.00'} dk</span>
                </div>
            </div>
            <div className={`px-4 py-2 rounded-full text-sm font-bold border ${call.status === 'success' || call.status === 'completed' ? 'bg-green-900/50 text-green-400 border-green-800' : 'bg-gray-700 text-gray-300 border-gray-600'}`}>
                {call.status === 'success' || call.status === 'completed' ? 'Başarılı' : call.status}
            </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-white"><Headphones className="w-5 h-5 text-blue-400"/> Ses Kaydı</h2>
            {call.recording_url ? (
                <audio controls className="w-full mt-2 rounded-lg">
                  <source src={call.recording_url} type="audio/mpeg" />
                  Tarayıcınız ses oynatmayı desteklemiyor.
                </audio>
            ) : (
                <p className="text-gray-500 text-sm italic">Ses kaydı bulunamadı veya işleniyor.</p>
            )}
          </div>

          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-white"><FileText className="w-5 h-5 text-yellow-400"/> Özet</h2>
            <div className="text-gray-300 text-sm leading-relaxed bg-gray-900/50 p-4 rounded-lg">
                {call.summary || 'Özet bulunamadı.'}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700 h-[600px] overflow-y-auto">
          <h2 className="text-lg font-semibold mb-6 text-white sticky top-0 bg-gray-800 pb-2 border-b border-gray-700">Konuşma Metni</h2>
          {renderTranscript()}
        </div>

      </div>
    </div>
  );
}