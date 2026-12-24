# Geliştirme araçları

Bağımlılıkları `npm ci` ile yükleyin.

- `npm run format`: Dosyaları Prettier ile biçimlendirir.
- `npm run format:check`: Biçimlendirmeyi dosyaları değiştirmeden kontrol eder.

`.editorconfig` girinti, karakter kodlaması ve satır sonlarını tanımlar.
`.gitattributes` metin dosyalarının satır sonlarını Git üzerinde düzenler.
Yerel ortam dosyaları Git dışında tutulur; `.env.example` ve `.env.*.example`
şablonları sürüm kontrolüne eklenebilir.

Next.js çıktıları ve otomatik oluşturulan `next-env.d.ts` Git dışında tutulur.
