# İçerik çevirileri çalışma alanı — 19 Ekim 2026

Kullanıcının mevcut uygulamaya uygun frontend tasarım isteği kapsamında, uzun
çeviri formu iki bölümlü çalışma alanına dönüştürüldü. Kaynak/çeviri karşılaştırması,
içerik arama, eksik çeviri filtresi, içerik bazında ilerleme ve kaydetme çubuğu
aynı ekranda yer alır. Ekranın mevcut BETA durumu ve bölüm bağlantıları korunur.

## Sahiplik ve tasarım kararları

- Renkler mevcut `styles/tokens.css` semantik rollerinden ve onaylı paletten gelir.
  Yeni token, sabit renk, UI kütüphanesi veya global görünüm kuralı eklenmez.
- `translations.module.css` feature kompozisyonunun yüzeylerini, içerik gezinmesini,
  kaynak metni, progress göstergesini ve responsive yerleşimini sahiplenir.
- Button, Input, Select, Textarea, Icon, Text ve EmptyState mevcut ortak komponentlerdir;
  ölçüleri ve durum görünümleri sayfa tarafından değiştirilmez.
- Dashboard CSS'inde yalnız çeviri formunun 720px sınırı kaldırılarak mevcut tam
  genişlikteki görünüm sayfası yerleşimiyle aynı gruba alınır.
- Geniş ekranda içerik listesi ve kaynak/çeviri sütunları yan yanadır. 1100px altında
  her alanın kaynağı çevirisinin üstüne, 700px altında içerik listesi editörün üstüne
  geçer. Mobil kaydetme çubuğu normal akıştadır.

## Davranış

- İlerleme, seçili dilde kaynakta dolu olan alanların tamamının çevrildiği içerikleri
  sayar. Boş kaynak açıklaması/içerik/alerjenler tamamlanma için zorunlu değildir.
  Bu gösterge bir yayınlama veya doğrulama engeli oluşturmaz.
- Eksik filtresinde son alan tamamlanınca içerik listeden çıkar; aktif editör
  değişmez. Böylece kullanıcı yazarken başka bir içeriğe atlamaz. Arama, filtre,
  dil veya sayfa değişiminde uygun ilk içerik seçilir.
- Çeviriler üst form state'inde kalır; içerik ve dil değiştirince kaybolmaz.
  Sayfalama 20 içeriktir; arama tüm içeriklerde çalışır.
- Kaynak metin ayrı okunabilir alandadır; çeviri metinleri `dir="auto"` ve seçili
  dilin `lang` değeriyle gösterilir. Yerel anchor gezinmesi editöre ulaşır.
- Kaydetme, validation, draft/publish ve ücretli erişim akışları mevcut ExperienceForm
  ve server action üzerinden devam eder; veri modeli veya backend değiştirilmez.

## Doğrulama

- Altı izole Playwright testi: dil/içerik değişiminde değer koruma, arama, sayfalama,
  eksik filtresi, tamamlanma hesabı, boş durum, Arapça alan yönü ve
  1440/768/390/320px yatay taşma/görsel kontrolleri.
- Mevcut Safari oturumunda 125 içerikli gerçek çeviri route'u görüntülendi;
  masaüstü kaynak/çeviri yerleşimi gözle incelendi. Kayıt veya yayın gönderilmedi.
  Bu gözlem tüm D3 senaryolarını kapatmaz; gerçek veri yazma kabulü yapılmadı.
- Lint, TypeScript ve production build başarılı. Unit paketinde 228/232 geçer;
  dört mevcut guard hatası `.auth-visual-logo .app-logo` compat kaydından gelir.
  `style:check` aynı mevcut kayda takılır; bu çalışma yeni ihlal eklemez.
- Genel format kontrolündeki beş mevcut dosya uyarısı korunur. Yeni/değiştirilen
  çeviri dosyaları formatlıdır. Guard policy, istisna ve baseline değiştirilmez.
