# Üçlü menü görseli — 17 Ekim 2026

Kullanıcının yüklediği 01 - Editorial.svg, 02 - Bistro.svg ve 03 - Garden.svg
Görünüm & Kimlik kartındaki eski HTML menü çizimlerinin yerine konuldu.
Kaynaklar masaüstünden `public/images/menu-previews/` dizinine byte düzeyinde
aynı kopyalandı. SVG path, mask ve yerel clipPath referansları incelendi;
script, event handler, foreignObject ve harici kaynak referansı yoktur.
Görselin kendi marka/premium şablon renkleri bağımsız artwork olarak korunur.

Next Image orijinal vektörleri img kaynağı olarak yükler. Editorial/Garden
390×696, Bistro390×679 oranları korunur. Üst üste sıralama, döndürme ve gölge
feature sahibinde kalır; eski metin/sahte menü stilleri kaldırıldı. Bu kompozisyon
dekoratiftir; içeriğin erişilebilir açıklaması kart metninde yer alır.

Yeni üç dosya için yalnız `other artwork` grubunun digest'i kaynak incelemesi
sonrasında bilinçli güncellendi. Diğer artwork grupları, guard istisnaları ve
computed baseline'lar değiştirilmedi. Mobil/masaüstü route'ta görsellerin
başarıyla yüklendiği ve yatay taşma olmadığı doğrulanır.
