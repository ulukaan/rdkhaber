# Otomasyon API'leri (n8n / bot)

Bu klasör, site ve admin paneli yönetmek için kullanılan **Automation API** dokümantasyonudur.

Canlı base URL örnekleri:
- Yerel: `http://localhost:3000`
- Canlı: `https://duzceradikal.com`

Tüm endpoint'ler: `/api/automation/...`

Haber ekleyen yapay zekâ ajanları için ayrı ve kısıtlı uç nokta: [Haber ajanı API'si](#haber-ajanı-apisi)

Eski uyumluluk: `POST /api/n8n/publish` (aynı haber oluşturma mantığı)

---

## Kimlik doğrulama

`/api/automation/...` isteklerinde şu header'lardan **biri** zorunlu:

```http
Authorization: Bearer <N8N_API_KEY>
```

veya

```http
x-api-key: <N8N_API_KEY>
```

veya

```http
x-n8n-secret: <N8N_API_KEY>
```

veya

```http
x-automation-key: <N8N_API_KEY>
```

Sunucuda yalnızca `N8N_API_KEY` kabul edilir. `CRON_SECRET` ve `AUTH_SECRET` otomasyon anahtarı olarak kullanılmaz.

Hostinger / `.env` örneği:

```env
N8N_API_KEY=uzun-guclu-bir-anahtar
```

---

## Endpoint özeti

| Method | Path | Açıklama |
|--------|------|----------|
| GET | `/api/automation/ozet` | Panel özeti (sayılar + son haberler) |
| GET | `/api/automation/haberler` | Haber listesi |
| POST | `/api/automation/haberler` | Haber oluştur |
| GET | `/api/automation/haberler/:id` | Haber detay |
| PATCH | `/api/automation/haberler/:id` | Haber güncelle |
| DELETE | `/api/automation/haberler/:id` | Haber sil |
| GET | `/api/automation/kategoriler` | Kategori listesi |
| GET | `/api/automation/medya` | Medya listesi |
| POST | `/api/automation/medya` | Görsel yükle (URL veya dosya) |
| GET | `/api/automation/yorumlar` | Yorum listesi (varsayılan: onaysız) |
| PATCH | `/api/automation/yorumlar/:id` | Onayla / reddet |
| DELETE | `/api/automation/yorumlar/:id` | Yorum sil |
| GET | `/api/automation/ayarlar` | Salt okunur site ayarları |

Detaylı örnekler: [n8n-ornekler.md](./n8n-ornekler.md)

---

## Ortak yanıt formatı

Başarı:

```json
{ "ok": true, "...": "..." }
```

Hata:

```json
{ "ok": false, "error": "mesaj" }
```

---

## Haber oluşturma gövdesi

`POST /api/automation/haberler`

```json
{
  "title": "Başlık",
  "content": "<p>HTML içerik</p>",
  "summary": "Kısa özet",
  "coverImageUrl": "https://...",
  "categorySlug": "gundem",
  "categoryName": "Gündem",
  "tags": ["Düzce", "haber"],
  "status": "PUBLISHED",
  "isBreaking": false,
  "isFeatured": false,
  "inSpotlight": false,
  "inFiveHeadline": false,
  "sourceName": "n8n",
  "sourceUrl": "https://kaynak.ornek",
  "seoTitle": "...",
  "seoDescription": "...",
  "authorId": null
}
```

Zorunlu: `title`, `content`.  
`status`: `DRAFT` | `REVIEW` | `PUBLISHED` | `ARCHIVED`  
Kategori: `categoryId` / `categorySlug` / `categoryName` (yoksa ilk kategori)

Yanıtta `article.url` ve `article.absoluteUrl` gelir.

---

## Medya yükleme

### A) Uzak URL

```http
POST /api/automation/medya
Content-Type: application/json

{ "url": "https://ornek.com/foto.jpg" }
```

### B) Dosya (multipart)

```http
POST /api/automation/medya
Content-Type: multipart/form-data

file=<binary>
```

Dönen `media.url` değerini haberin `coverImageUrl` alanına yazabilirsiniz.

---

## Yorum moderasyonu

```http
PATCH /api/automation/yorumlar/{id}
{ "action": "approve" }
```

`action`: `approve` | `unapprove` | `reject` (reject = sil)  
veya `{ "approved": true }`

---

## Haber ajanı API'si

`/api/ajan/haberler`, haber ekleyen yapay zekâ ajanları içindir. Ajan kategorileri ve son haberleri okur, yalnızca **onay bekleyen** (`REVIEW`) haber oluşturur. Yayınlama, güncelleme ve silme yoktur; haberler `/admin/onay-kuyrugu` sayfasında onaylanır.

### Anahtar

Sunucu ortamına `AJAN_API_KEY` ekleyin ve uygulamayı yeniden başlatın. Ajana `N8N_API_KEY` vermeyin: o anahtar yayınlama ve silme yetkisi taşır.

- En az 24 karakter olmalı (`openssl rand -hex 32`).
- `N8N_API_KEY`, `CRON_SECRET` ve `AUTH_SECRET` değerlerinden farklı olmalı.
- Koşullar sağlanmazsa her istek `401` alır.

İsteklerde `Authorization: Bearer <AJAN_API_KEY>` veya `x-api-key: <AJAN_API_KEY>` gönderin.

### `GET /api/ajan/haberler`

`categories` (`slug`, `name`) ve son 100 haberi (`title`, `status`, `sourceUrl`, `createdAt`) döner. Ajan, haber göndermeden önce kategori slug'ını buradan seçmeli ve aynı haberin olup olmadığına bakmalıdır.

### `POST /api/ajan/haberler`

```bash
curl -X POST https://duzceradikal.com/api/ajan/haberler \
  -H "Authorization: Bearer $AJAN_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Haber başlığı",
    "summary": "Kısa özet",
    "content": "İlk paragraf.\n\nİkinci paragraf.",
    "categorySlug": "gundem",
    "sourceName": "Düzce Belediyesi",
    "sourceUrl": "https://kaynak.ornek/duyuru",
    "tags": ["Düzce"]
  }'
```

| Alan | Zorunlu | Sınır |
|------|---------|-------|
| `title` | Evet | 160 karakter |
| `summary` | Evet | 400 karakter |
| `content` | Evet | 30.000 karakter; HTML veya düz metin (boş satır yeni paragraf açar) |
| `categorySlug` | Evet | Var olan bir kategori |
| `sourceName` | Evet | 120 karakter |
| `sourceUrl` | Evet | 190 karakter, `http` veya `https` |
| `tags` | Hayır | En fazla 8 etiket, etiket başına 40, toplam 191 karakter; fazlası atılır |

Başka alanlar (`status`, `isBreaking`, `publishedAt`, `coverImageUrl` vb.) yok sayılır. Kapak görselini onaylayan kişi panelden ekler.

Başarılı yanıt (`201`):

```json
{ "ok": true, "id": "...", "title": "...", "status": "REVIEW", "adminUrl": "/admin/makaleler/..." }
```

| Kod | Anlamı |
|-----|--------|
| `400` | Eksik veya geçersiz alan, bilinmeyen kategori |
| `401` | Anahtar yanlış, tanımsız veya koşullara uymuyor |
| `409` | Bu `sourceUrl` ile haber zaten var |
| `429` | Son 24 saatte 30 ajan haberi sınırı doldu |
| `500` | Haber kaydedilemedi |

---

## n8n hızlı kurulum

1. Hostinger env'e `N8N_API_KEY` ekle, deploy et.
2. n8n'de **HTTP Request** node:
   - Method: POST
   - URL: `https://duzceradikal.com/api/automation/haberler`
   - Authentication: Header Auth → Name `x-api-key`, Value = anahtar
   - Body: JSON (yukarıdaki alanlar)
3. Kategori slug'larını önce `GET /api/automation/kategoriler` ile al.

---

## Güvenlik notları

- Anahtarı asla istemci tarafına / public repo'ya koyma.
- `/api/automation` admin paneli yetkisine eşdeğerdir (haber silme dahil). Haber ekleyen ajanlara bunun yerine `AJAN_API_KEY` verin.
- Rate limit / IP kısıtı istersen Hostinger veya n8n tarafında sınırla.
