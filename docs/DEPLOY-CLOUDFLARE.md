# schluesselfuerauto.de — Cloudflare'e yayına alma (Vercel'den geçiş)

Site, Cloudflare Workers üzerinde OpenNext adaptörüyle çalışır. Bu kılavuz hesap, gizli anahtarlar, GitHub bağlantısı ve DNS geçişi adımlarını anlatır.

## 0. Bilmeniz gerekenler

- Her iki Workers planında sıkıştırılmamış Worker paketi sınırı 64 MiB. CPU, istek ve R2 kullanımını plan seçerken değerlendirin. [Workers sınırları](https://developers.cloudflare.com/workers/platform/limits/)
- Windows'ta OpenNext, Turbopack paket dizinlerini kopyalarken Windows dizin bağlantısı (junction) kullanır. Böylece bu adım için Geliştirici Modu gerekmez.
- `NEXT_PUBLIC_*` değişkenleri **build sırasında** koda gömülür. Bunlar "build variables" olarak girilmeli; sadece `wrangler secret` ile girilirse etkisiz kalır.
- `wrangler.jsonc` dosyasında Worker adı `schluesselfuerauto`, R2 kovasının adı `schluesselfuerauto-opennext-cache`.

## 1. Hesap ve R2 kovası

1. Cloudflare hesabı açın ve e-postayı doğrulayın. [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Sol menü **Workers & Pages → Plans** bölümünden planı seçin.
3. **R2 Object Storage** → etkinleştirin.
4. Giriş yaptıktan sonra (bölüm 2) kovayı oluşturun:

```powershell
npx wrangler r2 bucket create schluesselfuerauto-opennext-cache
```

## 2. Giriş

```powershell
npm ci
npx wrangler login
```

Tarayıcı açıldığında **Allow** düğmesine basın. Doğru hesabı `npx wrangler whoami` ile doğrulayın.

## 3. Gizli anahtarlar ve değişkenler

Önce panelde `schluesselfuerauto` adlı bir Worker oluşturun veya bölüm 4 ile ilk yüklemeyi yapın. Değişkenleri ve gizli anahtarları ekledikten sonra alan adlarını bağlayın. Her komut değeri etkileşimli olarak sorar.

```powershell
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put MOLLIE_API_KEY
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put KV_REST_API_TOKEN
npx wrangler secret put B2B_PASSWORD
npx wrangler secret put B2B_SECRET
npx wrangler secret put ORDER_WEBHOOK_SECRET
npx wrangler secret put REVIEW_SECRET
npx wrangler secret put SLACK_ORDERS_WEBHOOK_URL
# Hoş geldin kodu, günlük silme işi, pazarlama e-postaları ve sohbet asistanı (hangisi ne açar: HANDOFF-DE.md):
npx wrangler secret put MARKETING_LINK_SECRET
npx wrangler secret put CRON_SECRET
npx wrangler secret put RESEND_WEBHOOK_SECRET
npx wrangler secret put ANTHROPIC_API_KEY
```

Hoş geldin kodu formu önceden derlenen sayfalarda durur. Bu yüzden `MARKETING_LINK_SECRET`, `REVIEW_SECRET`, `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` ve Redis değerleri Workers Builds'in build değişkenlerinde de (gizli olarak) bulunmalı.

Mevcut değerleri Vercel → Project → Settings → Environment Variables bölümünden doğrulayın. `ORDER_WEBHOOK_SECRET` değerini korumak Supabase bildirimlerini, `B2B_SECRET` değerini korumak mevcut B2B oturumlarını çalışır tutar. `MOLLIE_API_KEY` canlıda `live_…` olmalı. Upstash değişken adlarını kullanıyorsanız token için `npx wrangler secret put UPSTASH_REDIS_REST_TOKEN` çalıştırın ve aşağıdaki URL değişkeni olarak `UPSTASH_REDIS_REST_URL` kullanın.

Gizli olmayan runtime değişkenleri: Dashboard → Workers & Pages → `schluesselfuerauto` → **Settings → Variables and Secrets → Add (Type: Text)**:

| Ad | Değer |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase proje URL'si |
| `KV_REST_API_URL` veya `UPSTASH_REDIS_REST_URL` | Redis REST URL'si. Yukarıdaki token ile aynı çifti kullanın. |
| `MAIL_FROM` | örn. `Schlüssel für Auto <bestellung@schluesselfuerauto.de>` |
| `SHOP_OPEN_REVIEWS` | Yalnızca alıcılara yorum izni vermek için `0`. |
| `SHOP_INDEXABLE` | İndeksleme onayına kadar `0`. Açma adımı bölüm 9'da. |

Elle veya Workers Builds üzerinden sonraki yüklemelerde paneldeki metin değişkenlerini korumak için `wrangler.jsonc` içindeki `keep_vars` ayarı etkin. Tam liste `.env.example` dosyasında.

## 4. İlk deploy (elle, tek komut)

Windows PowerShell'de build değişkenlerini tanımlayıp yüklemeyi başlatın.

```powershell
$env:NEXT_PUBLIC_SITE_URL = "https://schluesselfuerauto.de"
$env:NEXT_PUBLIC_SUPABASE_URL = "https://PROJE.supabase.co"
$env:SHOP_INDEXABLE = "0"
npm.cmd run deploy
```

(`npm run deploy` önce `catalog` + build, sonra yükleme yapar.) Çıktıdaki `https://schluesselfuerauto.<hesap>.workers.dev` adresini açıp deneyin.

Yerel deneme için `npm run preview` çalıştırın. PowerShell betikleri engelliyse `npm.cmd` ve `npx.cmd` kullanın. Build değişkenlerini `.env.local`, Worker çalışma zamanı değişkenlerini `.dev.vars` dosyasına yazın. Örnek adlar `.env.example` dosyasında.

Windows'ta esbuild üst klasörü okuyamadığı için `Access is denied` verirse, proje dizininden boş bir sürücü harfiyle çalıştırın:

```powershell
subst W: "$PWD"
Push-Location W:\
$env:XDG_CONFIG_HOME = Join-Path $PWD ".wrangler/xdg"
npm.cmd run preview
# Ctrl+C ile durdurduktan sonra
Remove-Item Env:XDG_CONFIG_HOME
Pop-Location
subst W: /d
```

## 5. Workers Builds: GitHub'dan otomatik deploy

1. Dashboard → **Workers & Pages → schluesselfuerauto → Settings → Build → Connect** → GitHub'ı bağlayın, repoyu ve `main` dalını seçin.
2. **Build command:** `npx opennextjs-cloudflare build` (projenin `npm run build` komutu kataloğu otomatik üretir).
3. **Deploy command:** `npx opennextjs-cloudflare deploy`
4. **Build variables** (runtime değişkenlerinden ayrıdır, Builds bölümünde):
   - `NEXT_PUBLIC_MARKET` = `de`
   - `NEXT_PUBLIC_SITE_URL` = `https://schluesselfuerauto.de`
   - `NEXT_PUBLIC_SUPABASE_URL` = Supabase URL
   - `NEXT_PUBLIC_ELEVENLABS_AGENT_ID` (kullanıyorsanız)
   - `NEXT_PUBLIC_BASE_PATH` ve `NEXT_PUBLIC_HIDE_CONSENT` boş
   - `SHOP_INDEXABLE` = `0` (arama motoru yönergeleri build sırasında da üretildiği için yayına hazır olunca build ve runtime ayarlarından kaldırıp yeniden yükleyin)
   - `SHOP_OPEN_REVIEWS` = `0` (yalnızca alıcılara yorum izni verilecekse runtime ayarıyla aynı değeri kullanın)
   - `NODE_VERSION` = `24.22.2`
5. Kaydedin; bir commit push'layın veya "Retry build" deyin.

`src/lib/catalog.json` git'te yoktur, `npm run catalog` onu repodaki veri dosyalarından üretir (yerelde doğrulandı).

## 6. Özel alan adları

Alan adı Cloudflare DNS'inde etkin olduktan sonra bu adımları bölüm 9'daki geçiş sırasında uygulayın. Apex ve www için önce eski Vercel DNS kayıtlarını kaydedin, ardından çakışan A/AAAA/CNAME kayıtlarını kaldırın.

Worker → **Settings → Domains & Routes → Add → Custom domain**: `schluesselfuerauto.de` ve `www.schluesselfuerauto.de`. Sertifika otomatik gelir. `www` → apex için Rules → Redirect Rules ekleyin (301, `www` → `https://schluesselfuerauto.de`, yol ve sorgu korunmalı).

## 7. WAF kuralı (Hindistan engeli)

Eski `src/proxy.ts` Vercel'e özgü header'a bağlıydı ve silindi. Yerine: Dashboard → alan adı → **Security → WAF → Custom rules → Create rule**:

- **Rule name:** `Block IN (not bots, not API)`
- **Expression** ("Edit expression"):

```
(ip.geoip.country eq "IN" and not cf.client.bot and not starts_with(http.request.uri.path, "/api/"))
```

- **Action:** Block

Hindistan dışı trafik etkilenmez; bilinen botlar (Googlebot vb.) ve `/api/` (Mollie webhook'u) engellenmez.

## 8. Webhook kontrolleri

- **Mollie:** Kod her ödemede `webhookUrl` olarak `NEXT_PUBLIC_SITE_URL + /api/checkout/webhook` gönderir. `NEXT_PUBLIC_SITE_URL` doğru olmalı (build variable!). Mollie'de profilin alan adını doğrulayın. Geçişten sonra kontrollü bir test ödemesi yapın. Mollie'deki bildirimin `https://schluesselfuerauto.de/api/checkout/webhook` adresine gittiğini ve Worker'ın HTTP 200 döndürdüğünü günlüklerden doğrulayın. WAF kuralı `/api/` yolunu dışarıda bırakır.
- **Supabase:** Mevcut tetikleyicinin URL ve sırrını kontrol edin. Kurulum veya düzeltme gerekiyorsa DNS geçişinden sonra `supabase/0077_order_shipped_webhook.sql` içindeki iki yer tutucuyu değiştirin (`https://SHOP-DOMEIN.nl` → `https://schluesselfuerauto.de`; `VUL-HIER-HET-GEHEIM-IN` → `ORDER_WEBHOOK_SECRET` değeri) ve SQL Editor'de çalıştırın. Test: CRM'de bir siparişi "shipped" yapın; müşteriye takip e-postası gitmeli.

## 9. DNS geçişi

1. Mevcut DNS sağlayıcısında apex ve www kayıtlarının TTL'ini 300 saniyeye indirin. Önceki TTL süresinin dolmasını bekleyin.
2. `workers.dev` adresinde ana sayfayı, ürünü, sepeti, ödeme sayfasını ve sitemap'i açın. Ödeme bildirimi testini geçiş sonrası, Mollie'nin çağıracağı gerçek alan adında yapın.
3. Cloudflare'e alan adını ekleyin; mevcut tüm kayıtları (özellikle MX/TXT: e-posta!) birebir kopyalayın.
4. Nameserver değişiyorsa Cloudflare DNS üzerinde önce Vercel kayıtlarıyla trafiği sürdürün. Cloudflare alan adı etkin olunca bölüm 6'daki custom domain'leri ekleyin ve bölüm 7'deki WAF kuralını açın. Cloudflare proxy kayıtlarında TTL otomatik yönetilir.
5. Doğrulayın: `https://schluesselfuerauto.de`, `/sitemap.xml`, `/robots.txt`, test siparişi.
6. İndekslemeye hazır olduğunuzda `SHOP_INDEXABLE` değişkenini build ve runtime ayarlarından kaldırın ve yeniden yükleyin. Vercel projesini 1 hafta açık bırakın.

## 10. Geri alma (rollback)

- **Kod hatası:** Dashboard → Worker → **Deployments** → önceki sürüm → **Rollback**.
- **Her şey bozulursa:** Custom domain'i kaldırın, sakladığınız apex ve www DNS kayıtlarını Cloudflare DNS üzerinde Vercel'e geri çevirin. DNS önbelleklerinin süresi dolana kadar iki uç da trafik alabilir. Bu yüzden Vercel projesini hemen silmeyin.
- Her iki barındırma ortamında aynı Supabase projesini ve webhook sırrını kullanın. Geri alma sonrası açık ödemelerin Mollie bildirimlerini ve gönderim bildirimlerini kontrol edin.

## Bilinen sınırlar

- Yorum fotoğraflarını küçültmek için kullanılan `sharp` Workers'ta çalışmaz; kod bunu yakalar ve orijinal JPEG'i kaydeder (`src/app/review/actions.ts`).
- Görseller optimize edilmeden sunulur (`images.unoptimized`); ürün fotoğrafları zaten WebP.
- ISR önbelleği R2'dedir ve süre dolduğunda yenilemeyi Durable Object kuyruğu başlatır. `revalidateTag` kullanılmadığından etiket önbelleği kurulmadı.

## Yerel doğrulama

Windows'ta `npm run preview` ile ana sayfa, sitemap'ten seçilen Toyota ürün sayfası (`/produkt/sleutel-zonder-chip-voor-toyota-1ty5to`), `/warenkorb`, `/kasse`, `/sitemap.xml`, `/feed/google.xml` ve `/llms.txt` HTTP 200 döndürdü. Yerel R2 önbelleğine 36 kayıt yüklendi. Süre dolduktan sonraki ISR yenilemesi ve canlı webhook'lar ayrıca doğrulanmalı.

Yerel Wrangler paket ölçümü 28.259,44 KiB (27,60 MiB), gzip ile 3.947,66 KiB (3,86 MiB). Statik dosyalar ayrı sunulur.
