# schluesselfuerauto.de — Yayın kontrol listesi

Sırayla ilerleyin. Her adımda **kim**, **nerede** ve **bitince ne olacak** yazıyor.
Ayrıntılı komutlar: [`docs/DEPLOY-CLOUDFLARE.md`](DEPLOY-CLOUDFLARE.md). Geliştirici notları: [`HANDOFF-DE.md`](../HANDOFF-DE.md).

Kısaltmalar: 🧑 siz · 🤝 arkadaşınız (CarKey24, satıcı) · 🤖 Claude · ⚙️ Codex

Kararlar (değişirse bu dosyayı güncelleyin):
- Satıcı **CarKey24 / Berkan Acarol** (arkadaşınız). Impressum, Mollie ve faturalar onun adına.
- Veritabanı: **sizin ücretsiz Supabase projeniz** (Hollanda CRM'ine bağlı değil). Sonra arkadaşınıza aktarmak = Cloudflare'de iki anahtarı değiştirmek + `supabase/0081_orders_market.sql`.
- Yönetim paneli şimdilik yok: siparişler Supabase "Table Editor"de, e-posta ile bildirim.
- Site hemen satış yapmayacak: önce test adresi, ödeme çalışınca gerçek alan adı ve Google.

Şifre, API anahtarı ve doğrulama kodlarını **her zaman siz (veya arkadaşınız) girer**. Claude ve Codex bunları girmez.

---

## Aşama A — Hesaplar (siz, ~1 saat)

| # | Kim | Nerede | Ne | Bitince |
|---|---|---|---|---|
| A1 | 🧑 | workspace.google.com | Google Workspace, alan adı `schluesselfuerauto.de`, yönetici hesabı; takma adlar `info@` ve `bestellung@`. 2 adımlı doğrulamayı açın. | Doğrulama TXT kaydını not edin (A3'te girilecek). |
| A2 | 🧑 | dash.cloudflare.com | Workspace e-postasıyla hesap → "Add a domain" → `schluesselfuerauto.de` (Free plan) → verilen 2 nameserver'ı alan adı firmanızın panelinde girin. | Cloudflare "Active" der (birkaç saat sürebilir). |
| A3 | 🧑 | Cloudflare → DNS | Google'ın TXT doğrulama kaydı + MX `smtp.google.com` (öncelik 1) + SPF TXT `v=spf1 include:_spf.google.com ~all` + DMARC TXT `_dmarc` → `v=DMARC1; p=none; rua=mailto:info@schluesselfuerauto.de`. DKIM: Workspace Admin → Gmail → Kimlik doğrulama. | `info@` adresine test e-postası gelir. |
| A4 | 🧑 | Cloudflare → Workers Paid | Aylık 5 $ planı açın (ödeme bilgisini siz girersiniz). R2'yi etkinleştirin. | DEPLOY-CLOUDFLARE §1. |
| A5 | 🧑 | supabase.com | Workspace e-postasıyla hesap → New project, bölge **Frankfurt (eu-central-1)**, güçlü DB şifresi (kendinize saklayın). | Project URL ve `service_role` anahtarı: Settings → API. |
| A6 | 🧑 | resend.com | Hesap → Domains → `schluesselfuerauto.de` ekle → verilen DNS kayıtlarını Cloudflare'e girin. | Resend "Verified" der; API anahtarı oluşturun. |
| A7 | 🧑 | upstash.com | Hesap → Redis → Create database (bölge Frankfurt, Free). | REST URL ve REST token. |

## Aşama B — Veritabanı (Codex + siz, ~10 dk)

| # | Kim | Ne |
|---|---|---|
| B1 | ⚙️ | `supabase/schema-de.sql` hazırlanır (tablolar `orders`, `product_reviews`, `product_overrides`, `leads`, stok fonksiyonu, RLS). |
| B2 | 🧑 | Supabase → SQL Editor → dosyanın içeriğini yapıştır → Run. Hata çıkarsa ekran görüntüsünü Codex/Claude'a verin. |

## Aşama C — Bağlama ve test yayını (siz + Claude, ~30 dk)

| # | Kim | Ne |
|---|---|---|
| C1 | 🧑 | Terminalde `npx wrangler login` → tarayıcıda "Allow". |
| C2 | 🧑 | Gizli anahtarları girin: DEPLOY-CLOUDFLARE §3 (`npx wrangler secret put …`). Mollie anahtarı **henüz yok**, boş geçin. |
| C3 | 🤖 | GitHub'a gönderme (onayınızla) ve ilk deploy (`npm run deploy`, §4). Site `….workers.dev` adresinde açılır. |
| C4 | 🤖 | Ana sayfa, ürün, sepet, kasa, yasal sayfalar kontrolü. Kasa "ödeme yok" uyarısı verir — beklenen. |

## Aşama D — Arkadaşınız (ödeme ve yasal onay)

| # | Kim | Ne |
|---|---|---|
| D1 | 🤝 | Mollie → yeni **website profile** `schluesselfuerauto.de`; PayPal, kart, SEPA/Überweisung, Apple Pay açık; alan adı doğrulama. |
| D2 | 🤝 | Mollie anahtarını girer: `npx wrangler secret put MOLLIE_API_KEY` (veya size verir). Önce `test_…` anahtarla deneme. |
| D3 | 🤝 | Impressum, AGB, Datenschutz'u okuyup onaylar; **BTW-ID (USt-IdNr)** verir → 🤖 Impressum'a eklenir. |
| D4 | 🧑 | Arkadaşınızı Supabase organizasyonuna üye ekleyin (veri sorumlusu onun şirketi). |
| D5 | 🤖 | Test ödemesi: sipariş Supabase'e düşer mi, e-posta gelir mi, Widerrufsbelehrung e-postada mı. |

## Aşama E — Canlıya alma (Claude yönlendirir, ~1–2 saat)

| # | Kim | Ne |
|---|---|---|
| E1 | 🤖🧑 | Worker'a özel alan adı `schluesselfuerauto.de` + `www` (§6), WAF kuralı (§7). |
| E2 | 🤖 | Canlı sitede tarama: Hollandaca yok, 301'ler, GTM yalnız onaydan sonra. |
| E3 | 🤖🧑 | Google Search Console: alan mülkü, DNS doğrulama, sitemap `https://schluesselfuerauto.de/sitemap.xml`. |
| E4 | 🤖🧑 | GA4: yeni mülk + web akışı; Tag Manager `GTM-WCSPZ8Z4`: GA4 etiketi (`analytics_storage`), Google Ads dönüşümü `purchase` (`ad_storage`); önizleme testi; yayınla (onayınızla). |
| E5 | 🤖 | Hollanda reposuna karşılıklı hreflang notu (HANDOFF-DE.md, son bölüm) — arkadaşınızın geliştiricisine iletilir. |

## Bekleyenler (yayını engellemez)
- Yeni logo ("Schlüssel für Auto" yazılı) → `public/images/logo/` içindeki iki dosya değiştirilir.
- Yönetim paneli (satış başlayınca).
- Yasal kayıtlar (ilk koliden önce, arkadaşınız): LUCID (VerpackG), Stiftung EAR (BattG/ElektroG), AB içi satış yılda 10.000 €'yu geçerse OSS.
