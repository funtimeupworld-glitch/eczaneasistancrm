import React from 'react';
import { cn } from '@/lib/utils'; // Tailwind birleştirici util'i varsayılıyor

// 1. GÖRSEL LİSTESİ: Lütfen Hostinger'a yüklediğiniz 10 görselin yolunu BURADA LİSTELEYİN
// Örnek: Eğer public/logos/ klasörüne yüklediyseniz:
const LOGOS = [
  '/logos/logo1.png',
  '/logos/logo2.png',
  '/logos/logo3.png',
  '/logos/logo4.png',
  '/logos/logo5.png',
  '/logos/logo6.png',
  '/logos/logo7.png',
  '/logos/logo8.png',
  '/logos/logo9.png',
  '/logos/logo10.png',
];

// Sonsuz döngü efekti için logoları 2 kez kopyalıyoruz
const MARQUEE_ITEMS = [...LOGOS, ...LOGOS]; 

const LogoMarquee = ({ className }: { className?: string }) => {
  return (
    // bg-transparent ile arka planı şeffaf yaptık. py-6 ile dikey boşluk bıraktık.
    <div className={cn("relative w-full overflow-hidden bg-transparent py-6 md:py-8", className)}>
      
      {/* animate-marquee: Tailwind config'de tanımladığımız kaydırma animasyonu.
        whitespace-nowrap: Görsellerin yan yana kalmasını zorlar.
      */}
      <div 
        className="flex animate-marquee whitespace-nowrap" 
      >
        {MARQUEE_ITEMS.map((src, index) => (
          <img
            key={index}
            src={src}
            alt={`Müşteri Logosu ${index % LOGOS.length + 1}`}
            // h-12 (48px) yüksekliği ayarlar, mx-8 aralık bırakır, opacity-70 şeffaflığı verir.
            className="h-12 mx-8 inline-block object-contain opacity-70 transition-opacity hover:opacity-100"
            style={{ maxHeight: '48px', width: 'auto' }} 
          />
        ))}
      </div>
    </div>
  );
};

export default LogoMarquee;