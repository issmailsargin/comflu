export interface LegalSection {
  heading: string;
  body: string[];
}

export interface LegalDocument {
  id: 'privacy' | 'terms';
  title: string;
  lastUpdated: string;
  contactEmail: string;
  intro: string;
  sections: LegalSection[];
}

export const LEGAL_STORAGE_KEY = 'comflu_legal_accepted';

export const PRIVACY_POLICY_DOC: LegalDocument = {
  id: 'privacy',
  title: 'Gizlilik Politikası',
  lastUpdated: 'Son Güncelleme: 28 Aralık 2026',
  contactEmail: 'contact.comflu@gmail.com',
  intro:
    'Comflu (comflu.app), gördüğün ürünleri anında tanıyan ve ABD mağazaları arasında şeffaf USD fiyat karşılaştırması sunan bağımsız bir keşif uygulamasıdır. Comflu şu anda erken önizleme (Early Preview) aşamasındadır ve kişisel hesap verisi toplamaz.',
  sections: [
    {
      heading: '1. Kişisel Hesap Verisi Toplanmaz (Erken Önizleme)',
      body: [
        'Comflu’nun temel video keşif, görsel tarama ve fiyat karşılaştırma özelliklerini kullanmak için hesap açmanız veya kişisel kimlik bilgisi paylaşmanız gerekmez.',
        'İsteğe bağlı olarak "Erken Erişim" bekleme listesine bıraktığınız e-posta adresi yalnızca lansman daveti göndermek için kullanılır ve üçüncü taraflarla paylaşılmaz.',
      ],
    },
    {
      heading: '2. Görsel Tarama & Kamera İşleme',
      body: [
        'Kamerayla çektiğiniz, yüklediğiniz görseller veya yapıştırdığınız ürün bağlantıları yalnızca ürünü tanımak ve canlı mağaza fiyatlarını getirmek amacıyla işlenir.',
        'Görseller tarayıcınızda sıkıştırılır, kalıcı olarak yayınlanmaz veya reklam amaçlı satılmaz.',
      ],
    },
    {
      heading: '3. Yerel Tarayıcı Depolama (localStorage)',
      body: [
        'Comflu, "Kaydedilenler" listenizi, beğendiğiniz videoları, Koyu/Açık tema tercihinizi ve son görsel taramalarınızı cihazınızda saklamak için yalnızca tarayıcınızın localStorage alanını kullanır.',
        'Tarayıcı verilerinizi temizleyerek tüm yerel tercihlerinizi istediğiniz an silebilirsiniz.',
      ],
    },
    {
      heading: '4. Üçüncü Taraf Mağazalar & Video Oynatıcılar',
      body: [
        'Comflu sizi Amazon, Best Buy, Sephora, Nike, Walmart ve Target gibi bağımsız üçüncü taraf mağazalara yönlendirir ve gömülü video akışları gösterebilir.',
        'Dış bağlantılara tıkladığınızda ilgili mağazanın kendi gizlilik ve çerez politikaları geçerlidir.',
      ],
    },
    {
      heading: '5. İletişim & Güncellemeler',
      body: [
        'Gizlilik politikamızla ilgili tüm sorularınız için contact.comflu@gmail.com adresinden bize ulaşabilirsiniz.',
      ],
    },
  ],
};

export const TERMS_OF_USE_DOC: LegalDocument = {
  id: 'terms',
  title: 'Kullanım Koşulları',
  lastUpdated: 'Son Güncelleme: 28 Aralık 2026',
  contactEmail: 'contact.comflu@gmail.com',
  intro:
    'Comflu (comflu.app) hizmetini kullanarak aşağıdaki temel kullanım koşullarını kabul etmiş sayılırsınız.',
  sections: [
    {
      heading: '1. Yalnızca Bilgilendirme & Fiyat Karşılaştırma Hizmeti',
      body: [
        'Comflu doğrudan ürün satışı yapmaz, ödeme almaz, stok tutmaz ve kargo/iade süreçlerini yürütmez.',
        'Gösterilen tüm ABD Doları ($) fiyatlar ve stok bilgileri bilgilendirme amaçlıdır; satın alma işlemleri yönlendirilen üçüncü taraf mağazalarda gerçekleşir.',
      ],
    },
    {
      heading: '2. Fiyat & Stok Doğruluğu',
      body: [
        'Görsel ürün eşleştirmeleri, 30 günlük fiyat trendleri, satıcı güven puanları ve teslimat tahminleri analiz anındaki verilere dayanır ve mağaza sayfalarında anlık olarak değişebilir.',
        'Satın almadan önce nihai fiyatı, vergileri ve kargo şartlarını hedef mağazada doğrulamanız önerilir.',
      ],
    },
    {
      heading: '3. Üçüncü Taraf Markalar & Bağlantılar',
      body: [
        'Uygulamada yer alan tüm marka adları ve ürün görselleri ilgili hak sahiplerine aittir; yalnızca ürün tanıma ve karşılaştırma amacıyla gösterilir.',
      ],
    },
    {
      heading: '4. Sorumluluk Sınırı',
      body: [
        'Comflu "olduğu gibi" sunulur. Üçüncü taraf mağazalarda gerçekleşen işlemlerden veya anlık fiyat değişikliklerinden Comflu sorumlu tutulamaz.',
        'Sorularınız için contact.comflu@gmail.com adresine yazabilirsiniz.',
      ],
    },
  ],
};
