# Görsel temizliği ve işlem izleme

19 Ekim 2026: Kullanıcının mevcut ekran görüntüsüne dayalı frontend tasarımı.
Mevcut Manrope, merkezi renk tokenları, ortak Button / Badge / Icon / Text
sözleşmeleri korunur. Yeni UI bağımlılığı veya veri işlemi eklenmez.

`components/menu/operations/assets-workspace.tsx` arşiv ve işlem kayıtlarının
sunum sahibidir; görünümü aynı isimli CSS Module yönetir. Route veri okumalarının,
50 dosya / 20 olay sınırının ve OperationsPanel silme onayının işleyişi değişmez.
Eski pencere başlıkları, dekoratif trafik ışıkları ve tek sütunlu geniş boşluk
kaldırıldı. ExportControls tarafından kullanılan global `.asset-note` korunur.

Özet yalnız mevcut veri sayısını gösterir; toplam depolama veya kazanılacak alan
hesaplanmaz. Kullanılan görsellerin korunması ve 7 günlük eşik mevcut temizleme
sözleşmesini anlatır. Dolu arşivde dosya adları, önizleme ve kullanım durumu;
boş arşivde CSS ve mevcut ikonlardan oluşan dekoratif görsel gösterilir.
İşlem listesinde tür, başarı/hata metni ve Europe/Istanbul tarihleri bulunur.
Temizleme boşken devre dışıdır, dosya varken mevcut onay dialogunu açar.

1100px altında arşiv ve işlemler tek sütuna döner. 600px altında özet iki sütun
ve ayrı koruma satırıdır. Ortak kontrollerin görünümü sayfa CSS'iyle ezilmez.
Metinlerin Türkçe ve İngilizce karşılıkları mevcut sözlüğe eklenir.

## Doğrulama

İzole `assets.spec.ts`, 1440 / 1100 / 768 / 390 / 320px genişliklerde boş ve
dolu arşivi, boş işlem listesini, hata metnini, düğme durumunu, temizleme callback'ini
ve yatay taşmayı kontrol eder. Test verileri sentetiktir; gerçek storage silinmez.
Bu test gerçek yetkili route veya Supabase veri kabulü yerine geçmez.

Typecheck ve üretim build geçti. Proje geneli style:check ve dört unit guard testi,
çalışmadan önce de bulunan `styles/compat/global-before-text.css` içindeki
`.auth-visual-logo .app-logo` compat-growth kaydında başarısız. Guard policy veya
baseline değiştirilmedi. Genel format kontrolünde görev dışı beş dosya başarısız;
bu çalışmanın dosyaları ayrı kontrol edilir. Gerçek Safari route kabulü,
kullanıcının tarayıcıyı eşzamanlı kullanması nedeniyle tamamlanamadı.
