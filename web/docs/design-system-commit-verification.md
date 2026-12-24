# Aşama 0–6 — son doğrulama ve koşullu kapanış

Kullanıcı Aşama 0–6 çalışmalarını koşullu kabul etti ve yalnız yerel commit oluşturulmasına izin verdi. Yeni refactoring başlatılmadı. Önceki raporlardaki test keşfi sınırlaması aşağıdaki gerçek CLI sonucu ile güncellenmiştir; diğer D kabul sınırları sürer.

## Son kontroller

- Başlangıç HEAD: `5a9d347ceffade9fb21b7db1cd05fa5ac65ad4bd`; index boştu. Güncel çalışma ağacı incelendi; eski HEAD tasarım baseline'ı yapılmadı.
- ESLint sıfır hata/uyarı, TypeScript, unit189/189, style:check, bütün proje Prettier, production build ve git diff --check başarılı.
- İlk Playwright koşumu gerekli Chromium executable'ı bulunmadığından5 testte launch hatası verdi. `npx playwright install chromium` ile projenin sabit Playwright sürümünün resmi tarayıcı paketi kuruldu.
- Ardından `npm run test:design-system` gerçek CLI koşumu: **5/5 passed,10.7s**.1440/768/390/320 viewport ve authored CSS browser grammar testi geçti. Snapshot/baseline otomatik değiştirilmedi, testler gevşetilmedi, veri yazan E2E çalıştırılmadı.
- `.github/workflows/design-system.yml` npm ci, Node24/.nvmrc, statik kalite komutları, production build, Chromium kurulumu (`--with-deps chromium`) ve gerçek browser test komutunu içerir. İki job mevcut; continue-on-error yoktur. Hosted Linux CI henüz tetiklenmedi; yerel macOS CLI sonucu hosted başarı değildir.

Kanıtlar çalışma ağacı dışındaki `final-commit/` dizininde: başlangıç status/HEAD/patch, checks.json, build.log, ilk launch hata kaydı, browser-install.log ve başarılı playwright-installed.log. Test screenshot/artifact'ları ignored test-results içindedir; commit'e alınmaz. Credential/ortam dosyası, storageState, build çıktısı veya büyük test artifact'ı seçilmedi. Seçili dosyalar credential örüntüleri ve boyut bakımından denetlendi; en büyük kaynak dosya yaklaşık76KB.

## Seçici commit kapsamı ve korunmuş değişiklikler

Aşağıdaki kaynak/test/doküman dosyaları Aşama0–6'nın henüz commitlenmemiş çalışma kapsamıdır; explicit dosya listesiyle stage edilir, git add -A kullanılmaz.

Commit dışında korunanlar:

- `styles/tokens.css`: kullanıcının mevcut red-hover deklarasyon sıralaması; değer değişikliği yok. Çalışma ağacında kalır.
- `public/brand/logo-dine.svg`: kullanıcının önceden yaptığı silme; geri getirilmez, commit'e alınmaz.
- Üst çalışma alanındaki `/Users/macbook/Documents/huzstudio/docs/codex.md`: önceki aşamada güncellenen ajan talimatı nested repository dışındadır; bu commit'e dahil edilemez ve olduğu gibi kalır.

Önceki commit'ler ve tüm geri dönüş arşivleri korunur. Push, merge, tag ve deployment yapılmaz. Commit hash'i commit sonrası kullanıcıya bildirilir; bu belgeye hash eklemek için ikinci commit oluşturulmaz.

## Açık takip işleri

- D1 Classic light/dark/search/public hostname; D2 eksik onboarding/anonim auth; D3 Pro/schedule/import/translations/plan sınırı; D4 custom-domain/DNS ve domain Input sınırları korunur. İzole test başarısı gerçek route kabulü değildir.
- Dolu unused-assets/pagination/sold-out/network-error/gerçek medya-crop/QR-PDF veri fixture eksikleri ayrı kabul işleridir. Yeni veri oluşturulmadı.
- Currency360/540 frame ve Toast kalıcılık/3000ms davranışı ürün kararı bekler.
  -11 global istisna, özel domain Input ve55 exact feature composition kaydı mevcut gerekçeleriyle korunur; bu commit bunları kaldırmaz veya yeni tasarım varyantı saymaz.
- Push/PR için ayrıca kullanıcı izni gerekir. Sonrasında hosted iki job'ın gerçek sonucu incelenmelidir. GitHub repository yöneticisi branch rules/branch protection altında **Static contracts and production build** ve **Isolated component visual contracts** check'lerini required yapmalı; PR review ve baseline/policy farklarının açık incelemesini zorunlu tutmalıdır. Bu görev remote ayar değiştirmez.

Durum: **Koşullu kabul edilmiş Design System refactoring süreci kapatılıyor.** Açık kabul işleri başarılı gibi raporlanmaz; yeni CSS/komponent/mimari aşaması başlatılmaz.

## Commit dosyaları

- `AGENTS.md`
- `app/dashboard-design.css`
- `app/design-system.css`
- `app/dine/dashboard/apps/error.tsx`
- `app/dine/dashboard/apps/qr/error.tsx`
- `app/dine/dashboard/apps/qr/page.tsx`
- `app/dine/dashboard/membership/page.tsx`
- `app/dine/dashboard/menu/[menuId]/page.tsx`
- `app/dine/dashboard/menu/error.tsx`
- `app/dine/dashboard/menu/not-found.tsx`
- `app/dine/dashboard/settings/operations/operations.css`
- `app/dine/dashboard/settings/operations/page.tsx`
- `app/dine/dashboard/settings/page.tsx`
- `app/dine/dashboard/store/error.tsx`
- `app/dine/landing.module.css`
- `app/globals.css`
- `app/page.tsx`
- `components/billing/plan-upgrade-dialog.module.css`
- `components/dashboard/launch-dialog.tsx`
- `components/dashboard/sidebar.module.css`
- `components/menu/category-picker.module.css`
- `components/menu/currency-info.tsx`
- `components/menu/experience/editor-page.tsx`
- `components/menu/feedback.module.css`
- `components/menu/pagination.tsx`
- `components/menu/product-list.tsx`
- `components/menu/publication-panel.tsx`
- `components/onboarding/asset-upload.module.css`
- `components/settings/logout-option.module.css`
- `components/settings/logout-option.tsx`
- `components/ui/button.module.css`
- `components/ui/button.tsx`
- `components/ui/index.ts`
- `components/ui/select.module.css`
- `components/ui/toast.module.css`
- `docs/css-architecture.md`
- `docs/design-system-tokens.md`
- `docs/design-system.md`
- `docs/ui-components.md`
- `docs/ui-style-exceptions.json`
- `eslint.config.mjs`
- `package.json`
- `scripts/check-ui-ownership.mjs`
- `styles/compat/global-before-text.css`
- `tests/ui/components.test.mjs`
- `tests/ui/css-colors.test.mjs`
- `tests/ui/ownership.test.mjs`
- `.github/pull_request_template.md`
- `.github/workflows/design-system.yml`
- `components/menu/currency-info.module.css`
- `components/settings/settings-link.module.css`
- `components/settings/settings-link.tsx`
- `components/ui/empty-state.module.css`
- `components/ui/empty-state.tsx`
- `docs/codex.md`
- `docs/css-cleanup.md`
- `docs/design-system-final-acceptance.md`
- `docs/design-system-guard-policy.json`
- `docs/design-system-guardrails.md`
- `docs/fixed-color-responsibilities.json`
- `docs/page-design-system-audit.md`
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
- `tests/ui/css-cleanup.test.mjs`
- `tests/ui/guard.test.mjs`
- `tests/ui/pages.test.mjs`
- `docs/design-system-commit-verification.md`
