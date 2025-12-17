import React from 'react';

// Görsellerinizi burada tanımlayın
const MARQUEE_IMAGES = [
  { src: '/logo1.png', alt: 'Müşteri Logo 1' },
  { src: '/logo2.png', alt: 'Müşteri Logo 2' },
  { src: '/logo3.png', alt: 'Müşteri Logo 3' },
  { src: '/logo4.png', alt: 'Müşteri Logo 4' },
  // KAYAN EFEKTE YETERLİ UZUNLUKTA OLMASI İÇİN DİZİYİ EN AZ 2-3 KEZ KOPYALAYIN
  { src: '/logo1.png', alt: 'Müşteri Logo 1' }, 
  { src: '/logo2.png', alt: 'Müşteri Logo 2' },
  // ... daha fazla tekrar
];

// Tailwind'de özel bir kaydırma animasyonu tanımlanmış olmalı.
// Eğer Tailwind'inizde 'marquee' animasyonu yoksa bu çalışmayabilir,
// bu yüzden inline CSS animasyonu kullanacağız.

const Marquee = () => {
  return (
    <div className="relative w-full overflow-hidden bg-red-600 py-4">
      {/* Kayan alanı barındıran iç kısım */}
      <div 
        className="flex whitespace-nowrap" 
        style={{ animation: 'marquee 60s linear infinite' }}
      >
        {MARQUEE_IMAGES.map((image, index) => (
          <img
            key={index}
            src={image.src}
            alt={image.alt}
            // Tailwind sınıfları ile görsel stilini belirleyin
            className="h-10 mx-8 inline-block object-contain filter grayscale hover:grayscale-0 transition-all duration-300"
            style={{ maxHeight: '40px' }} // Görsel yüksekliği
          />
        ))}
      </div>
      
      {/* NOT: Sonsuz döngü efekti için bu bileşen genellikle iki kez kopyalanır.
         Ancak React'te tek diziyi uzatmak daha temiz bir yöntemdir. 
         Marquee efekti için temel HTML/CSS: */}
      <style>{`
        @keyframes marquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            /* Görsel sayısına göre ayarlanabilir, burada 5 görselin genişliğinde kaymasını sağlıyoruz */
            transform: translateX(-50%); 
          }
        }
      `}</style>
    </div>
  );
};

export default Marquee;