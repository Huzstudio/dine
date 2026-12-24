# Aşama 0–6 — nihai mimari ve Aşama 6 sonuç raporu

**KOŞULLU KAPANIŞA HAZIR.** Otomatik korumalar ve yerelde doğrulanabilen teknik kapsam başarılıdır. D1–D4, eksik veri senaryoları, hosted CI ve yeni tarayıcı runner'ının tam koşum kabulü açık kalır. Koşullu kapanış kullanıcı adına onaylanmamıştır. Commit/push yapılmamıştır.

## Güncel mimari

Merkezi kaynak `styles/tokens.css`: 90 benzersiz token adı; temel palet, Open Sans typography/grid değerleri, semantik surface/action/text/border/focus/shadow rolleri ve ayrı customer kimlik renkleri. Bu aşamada dosya, isim, değer veya scoped tema mirası değiştirilmedi. Spacing/radius için her yerel değere yeni token üretilmedi.

Yükleme sırası tokens → globals → design-system → dashboard-design → dashboard-polish → menu-templates. Globals içinde reset → base → compat/global-before-text → typography sırası korunur. CSS Modules ortak UI ve feature görünümünün sahibidir; sayfalar layout'u yönetir. `compat` aktif kaynak sırası için kalır; yeni borç eklenemez. Yeni framework, UI paketi, runtime bağımlılığı veya stylesheet katmanı yoktur.

Ortak Input normal40/radius16, search dış shell48, floating56; Textarea bounded128–240; NotificationDialog desktop460/padding48/gap10 ve mevcut küçük mobil32/24 padding; restoran asset desktop128/mobil96 sözleşmeleri korunur. Button/Link/Surface, Select/Dropdown, Badge, Checkbox, Dialog, Toast, Panel/Card, EmptyState, navigation/sidebar ve feature Table/SettingsLink sözleşmeleri `ui-components.md` ve ilgili module'lerde kalır. Yeni komponent API'si eklenmedi. Currency frame360/540 ve Toast hata kalıcılığı/3000ms çelişkileri çözülmedi; ayrı ürün kararıdır.

## Aşama 6 uygulaması

- PostCSS + value parser + TypeScript AST tabanlı mimari denetim eklendi. Sabit UI renkleri, named colors, gradient/shadow renkleri, bilinmeyen token, alias döngüsü, mükerrer token, paralel custom-property, hatalı var suffix ve import/cycle denetlenir.
- Yeni global stylesheet, important, ID/tekrar-class specificity, compat büyümesi ve ortak kontrol appearance override'ları reddedilir. Input/native/Select sınırlarını koruyan eski testler de çalışmaya devam eder.
- Doğrudan kontrole verilen CSS Module class'ları, import alias'ları ve statik componentClasses çağrıları sahipliğe bağlanır. Layout width/flex/margin/position serbestliği korunur. Dinamik semantik benzerliklerin tamamını çözebildiği iddia edilmez.
- 11 global istisna + domain Input istisnası aynen korundu. Önceki guard'ın göremediği 55 mevcut feature appearance kaydı ayrıca tam imzayla sınırlandı. Bunlar yeni onaylı variant değildir; onaylı artwork/kompozisyon ve kalan mevcut borç ayrımı gerekçeleri kayıttadır. Sonradan eklenen deklarasyon veya stale kayıt hata verir.
- 4 important, 2 existing repeated-class specificity, 30 scoped property, 13 runtime bağ, 14 inline style ve 45 native control kaydı sınırlandı. 476 SVG artwork içeriği XML/digest review kontrolüne alındı. Marka/QR/PDF renkleri dashboard paletine zorlanmadı.
- Mevcut renk sorumluluk JSON'u tek CSS dışı renk envanteridir; ikinci renk token sistemi oluşturulmadı.
- 20 yeni guard/CI testi üretim dosyalarına dokunmadan in-memory fixture'larla ihlal/izinli kullanım davranışını doğrular.

Sınırlamalar ve review prosedürü: [kalıcı koruma sözleşmesi](design-system-guardrails.md). Policy veya baseline'ın kodla birlikte değiştirilmesini tek başına linter engelleyemez; reviewer ve protected branch gerekir. Genel CSS ölü-kod silme otomatı veya bütün semantik komponent tekrarlarını çözen bir araç oluşturulmadı.

## CI ve kalıcı tarayıcı altyapısı

`.github/workflows/design-system.yml` PR/main/master/manual tetiklemelerinde iki job tanımlar. Birincisi style, lint, typecheck, unit, Prettier, production build ve diff; ikincisi Chromium ile dört viewport komponent matrisi + browser CSS grammar kontrolüdür. Gerçek credential veya veri yazan E2E içermez. Tüm adımlar fail durumunda hata verir; allow-failure veya continue-on-error yoktur. Repository'de önceki workflow bulunmadığı için yeni GitHub Actions giriş noktası eklendi.

`test:design-system` izole gerçek komponent fixture'ını kullanır; Next production page, gerçek çeviri/navigation, account veya hostname kabulü değildir. İlk computed baseline belgeli ölçülerle karşılaştırılıp dört viewport'ta kaydedildi. Screenshotlar artifact'tır; raster farkları için otomatik baseline overwrite yoktur. Reduced-motion ayarı ve local font kullanılır; dış servis isteği yapılmaz. Beş test keşfi başarılıdır.

`test:design-system:routes` mevcut yetkili storageState ve önceden incelenmiş baseline gerektiren ayrı read-only runner'dır. Eksik/boş fixture başarısızdır; sessiz skip yoktur. Navigation ve DOM probe yapar; non-read-only browser isteklerini engeller; auth redirect/eksik selector/overflow hata verir. Gerçek veri fixture'ı bulunmadığı için bu runner burada koşulmadı. Route/state kabul matrisi ve D1–D4 adımları repository'dedir.

**Fiili doğrulama ayrımı:** Bu çalışmada CUA tarayıcısıyla dört viewport computed baseline, native controlled input/focus, Select klavye ve dört NotificationDialog ölçü/Escape kontrolü yapıldı. 5.305 authored deklarasyon gerçek Chromium `CSS.supports` kontrolünü geçti; geçersiz padding/gradient fixture'ları reddedildi. Son tekrar sırasında Codex tarayıcı bağlantısı kullanılamadı. Yeni Playwright suite'inin beş test keşfi ve TypeScript kontrolü yapıldı; suite CLI koşumu ve Linux hosted Chromium baseline uyumluluğu henüz başarılı sayılmıyor. Hosted Actions tetiklenmedi; remote push yapılmadı. Repository yöneticisinin iki job'ı required check olarak ayarlaması ayrıca gerekir.

## Teknik sonuçlar

| Kontrol                   | Sonuç                                                                       |
| ------------------------- | --------------------------------------------------------------------------- |
| Başlangıç unit            | 169/169                                                                     |
| Son unit/component/guard  | 189/189, başarısız/skip yok                                                 |
| ESLint                    | Başarılı, sıfır hata ve uyarı; max-warnings=0                               |
| TypeScript / Next typegen | Başarılı                                                                    |
| style:check               | AST denetimi + 10 mevcut renk/Input/import testi başarılı                   |
| Prettier                  | Bütün proje başarılı                                                        |
| Production build          | CI'daki sahte public servis değerleriyle yerelde başarılı                   |
| git diff --check          | Temiz                                                                       |
| İzole browser             | CUA ile gerçek ölçü/state kanıtları mevcut; yeni Playwright tam koşumu açık |
| Hosted CI                 | Tanımlandı, fiilen çalıştırılmadı                                           |
| Gerçek route E2E          | Bu aşamada koşulmadı; veri yazılmadı                                        |

İki eski Prettier borcu güvenle düzeltildi: membership/page.tsx ve plan-upgrade-dialog.module.css. TSX transpile AST (literal/identifier değerleri dahil) ve CSS AST eşdeğerdir; kullanıcı içeriği veya render edilen JSX whitespace değiştirilmedi. CSS satırı yalnız iki boş satırın kalkmasıyla 9669→9667 oldu. İlgisiz formatlama yapılmadı. Generated test-results yalnız ESLint kapsamından çıkarıldı; authored kaynak denetimleri gevşetilmedi.

## Mimari karşılaştırma ve metrik kapsamı

Aşağıdaki karşılaştırma aynı parser, aynı authored app/components/styles kapsamıyla yeniden hesaplandı; dependencies/generated/fixture/email HTML dahil değildir. “Aşama 3 başlangıcı” Aşama 0 değildir: mevcut en eski karşılaştırılabilir yerel arşivdir. Aşama 0'ın orijinal tüm-kaynak manifesti bu çalışma dizininde bulunmadığından kullanıcı geçmişindeki 603 renk literalini güncel CSS sayısıyla kıyaslayıp toplam azalış iddiası yapılmaz. Önceki aşama raporları tarihsel kanıt olarak korunur.

| Ölçüm                                         | Aşama 3 başlangıcı | Aşama 5 başlangıcı | Güncel |
| --------------------------------------------- | -----------------: | -----------------: | -----: |
| CSS dosya                                     |                 19 |                 44 |     45 |
| CSS satır                                     |               9955 |               9984 |   9667 |
| CSS kural                                     |               1850 |               1838 |   1776 |
| Deklarasyon                                   |               5619 |               5601 |   5427 |
| Global dosyada kural                          |               1264 |                924 |    873 |
| Module dosyada kural                          |                586 |                914 |    903 |
| Aynı dosya/koşul selector tekrarı             |                 24 |                 30 |     23 |
| important                                     |                  4 |                  4 |      4 |
| Merkezi renkli deklarasyon                    |                 34 |                 35 |     35 |
| Merkezi kaynak dışında CSS renkli deklarasyon |                  0 |                  0 |      0 |
| Merkezi benzersiz token adı                   |                 89 |                 90 |     90 |

Aşama 3 başlangıcı zaten önceki token/renk çalışmasını içerir; 0 dış renk bu yüzden sürecin ilk halini temsil etmez. Dosya sayısının artışı görünüm sahiplerinin CSS Module'lere ayrılmasındandır. 89→90 token farkı önceki kullanıcı orange-hover kararıdır; Aşama 6 yeni token eklemedi. Selector tekrarı tek başına hata değildir; responsive/state/scope sorumlulukları korunur. Aşama 5'teki55 selector dalı/174 deklarasyon temizliği bu aşamada yeniden yapılmış gibi sayılmaz.

Aşama 0–2 merkezi kaynak/cascade ayrımını;3 ortak komponent sahipliği ve API'leri;4 sayfa geçişleri/responsive düzeltmeleri;5 güvenli CSS temizliğini;6 bunların executable korumasını oluşturdu. Başlangıçta belge ve lokal override'lara bağlı olan kurallar artık parser/AST, contract test, exact exception ve CI ile incelenir. Genel borcun tümü silinmiş veya bütün gerçek ekranlar kabul edilmiş değildir.

## Güvenlik ve kullanıcı değişiklikleri

Baseline eski HEAD değil, 961 mevcut dosyalık çalışma ağacıdır. `stage6/before.tar.gz`, source SHA-256 manifesti, working/index patch ve HEAD/status kayıtları oluşturuldu; önceki arşivler değiştirilmedi. HEAD `5a9d347` ve index referansı korundu. Kullanıcı tarafından silinen logo geri getirilmedi. Merkezi token, palet dönüşümleri,11 istisna JSON'u, fixed-color sorumlulukları, lib/backend/public ve ortak UI kaynakları aynı kaldı. 624 korunan dosya hash kontrolünde beklenmedik fark yoktur. Üretim verisi/plan/domain/yayın değiştirilmedi; business logic/API refactoring yapılmadı.

Proje kökü dışındaki `/Users/macbook/Documents/huzstudio/docs/codex.md` içindeki “her değişiklikte otomatik commit/push” talimatı kullanıcının açık yetki kuralıyla çelişiyordu; yalnız bu talimat ve Design System yönlendirmesi güncellendi, eski içerik ayrıca arşivlendi. Nested AGENTS ve yeni proje docs/codex.md aynı kurala bağlandı. Bu dış dosya nested Git commit'ine kendiliğinden dahil olmaz.

## Açık riskler ve kabul kararı

- D1: Gerçek Classic light/dark/search/hostname fixture eksikliği. İzole customer surface ve Bahçe taslak preview yerine geçmez.
- D2: Yeni hesap onboarding ve ayrı anonim auth senaryoları; yeni hesap/CAPTCHA oluşturulmadı.
- D3: Pro çalışma/kapalı gün/import/translations ve plan-limit formları; plan yükseltilmedi.
- D4: Custom domain/DNS ve domain Input; gerçek bağlantı/disconnect yapılmadı.
- DATA: Dolu unused-assets, çok sayfalı pagination, sold-out, network error, gerçek medya/crop ve QR/PDF kabul verisi eksikleri sürer.
- Yeni Linux hosted browser suite tam koşumu ve required-check ayarı açık; bu eksikler unit başarısıyla kapanmış sayılmaz.
  - 11 global + domain Input +55 dar feature kaydı,4 important ve52 compat kuralı korunur. Her biri policy'de dosya/selector/koşul/deklarasyon ve yeniden inceleme koşuluyla sınırlıdır. Bunlar sınırsız bypass değildir.
- Currency360/540 ve Toast kalıcı/3000ms kararları kullanıcı/ürün sahibi tarafından ayrıca çözülmelidir.

A/B/C/D: Bu aşama yeni A görsel düzeltmesi yapmadı; yalnız biçimsel eşdeğerlik ve koruma eklendi. Doğrulanan kapsamda yeni B regresyonu saptanmadı. C kullanıcı renk/marka/kimlik değişiklikleri korundu. Yukarıdaki alanlar D olarak açık. Genel koşullu kabul kullanıcıya sunulur; otomatik kabul veya deploy/commit/push yapılmaz.

## Yeni geliştirme sözleşmesi

Önce ortak komponenti ve token rolünü araştır; sayfada görünüm yeniden üretme. Belgeli API ihtiyacını sahibinde çöz; rastgele variant/token ekleme. Layout'u sayfada tut; business logic'i görsel çalışmadan ayır. Kalite kapısını çalıştır; policy/baseline farkını somut tasarım gerekçesi ve önce/sonra kanıtıyla review'a sun. Erişilemeyen alanı başarılı gösterme. Commit/push için açık yetki bekle.

## Dosya listesi

Bu aşamanın tam listesi aşağıda; Aşama 4/5'ten devralınan diğer Git farkları bu aşamaya sayılmaz.

Düzenlenen mevcut dosyalar:

- `AGENTS.md`
- `app/dine/dashboard/membership/page.tsx`
- `components/billing/plan-upgrade-dialog.module.css`
- `docs/css-architecture.md`
- `docs/design-system.md`
- `eslint.config.mjs`
- `package.json`

Oluşturulan dosyalar:

- `.github/pull_request_template.md`
- `.github/workflows/design-system.yml`
- `docs/codex.md`
- `docs/design-system-guard-policy.json`
- `docs/design-system-guardrails.md`
- `playwright.design-system-routes.config.ts`
- `playwright.design-system.config.ts`
- `scripts/design-system/analyze.mjs`
- `scripts/design-system/check.mjs`
- `scripts/design-system/preview.mjs`
- `scripts/design-system/report.mjs`
- `tests/design-system-routes/readonly.spec.ts`
- `tests/design-system/computed-baseline.json`
- `tests/design-system/contracts.spec.ts`
- `tests/design-system/css-loader.mjs`
- `tests/design-system/fixture.tsx`
- `tests/design-system/i18n.ts`
- `tests/design-system/link.tsx`
- `tests/design-system/measure.mjs`
- `tests/design-system/route-matrix.json`
- `tests/design-system/tsx-loader.mjs`
- `tests/ui/guard.test.mjs`
- `docs/design-system-final-acceptance.md`

Repository dışı düzenleme: `/Users/macbook/Documents/huzstudio/docs/codex.md`. Dosya kaldırılmadı.
