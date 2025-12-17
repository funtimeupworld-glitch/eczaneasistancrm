import React from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { GradientButton } from '../ui/gradient-button';

export const ContactPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-24 pb-12">
      <div className="container mx-auto px-4">
        
        <div className="grid lg:grid-cols-2 gap-16">
            {/* İletişim Bilgileri */}
            <div>
                <h1 className="text-4xl font-bold mb-6">Bize Ulaşın</h1>
                <p className="text-gray-400 mb-10 text-lg">
                    Projelerimiz hakkında bilgi almak, demo talep etmek veya sadece merhaba demek için bize ulaşabilirsiniz.
                </p>

                <div className="space-y-8">
                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Mail className="w-6 h-6 text-blue-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">E-posta</h3>
                            <p className="text-gray-400">info@eczaneasistan.com</p>
                            <p className="text-gray-400">destek@eczaneasistan.com</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Phone className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Telefon</h3>
                            <p className="text-gray-400">+90 850 123 45 67</p>
                            <p className="text-sm text-gray-500">Hafta içi 09:00 - 18:00</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                            <MapPin className="w-6 h-6 text-green-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Ofis</h3>
                            <p className="text-gray-400">Teknopark İstanbul, Sanayi Mah.</p>
                            <p className="text-gray-400">Pendik / İstanbul</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* İletişim Formu */}
            <div className="bg-gray-900 p-8 rounded-3xl border border-gray-800">
                <form className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Adınız</label>
                            <input type="text" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Adınız Soyadınız" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">E-posta</label>
                            <input type="email" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none" placeholder="ornek@mail.com" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">Konu</label>
                        <input type="text" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Mesajınızın konusu" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">Mesajınız</label>
                        <textarea rows={4} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Size nasıl yardımcı olabiliriz?"></textarea>
                    </div>
                    <GradientButton className="w-full py-4 gap-2">
                        Gönder <Send className="w-4 h-4" />
                    </GradientButton>
                </form>
            </div>
        </div>
      </div>
    </div>
  );
};