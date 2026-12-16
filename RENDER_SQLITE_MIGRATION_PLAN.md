# RENDER PERSISTENT DISK — SQLITE XAVFSIZ MIGRATSIYA REJASI

## 1. Xavfsizlik tamoyillari
- **GitHub'ga yuklanmaydi:** `.gitignore` orqali `*.db`, `*.db-*`, `backups/` va `backend/uploads/*` fayllari ommaviy GitHub omboriga chiqmasligi kafolatlangan.
- **Bo'sh baza bilan almashtirish taqiqlangan:** `backend/scripts/migrate_sqlite_safe.py` manba baza `PRAGMA integrity_check == ok`, kamida `23` ta jadval va `total_rows > 0` bo'lmasa tiklashni rad etadi; maqsadli bazada ma'lumot bo'lsa ham avval zaxira nusxa olmasdan va aniq ruxsatsiz almashtirmaydi.
- **Destructive buyruqlar yo'q:** `DROP`, `TRUNCATE` ishlatilmaydi. Barcha ko'chirish `sqlite3.Connection.backup()` (atomik SQLite backup API) orqali bajariladi.
- **Bitta worker qoidasi:** SQLite fayl qulflanishini (lock) oldini olish uchun Render `startCommand` qat'iy `--workers 1` bilan ishlaydi (`render.yaml` da sozlangan).

## 2. Mavjud Backup va Jadval holati (Lokal manba)
- Tasdiqlangan backup manzili:
  `backups/pre_deploy_20261216_192815/backend/consultant_ai_mirzaobod.db` (`585,728` bayt)
- **23 ta jadval** va barcha mavjud yozuvlar saqlanadi:
  - `page_visit_analytics` (230), `economic_sectors` (11), `audit_logs` (9), `ai_consultation_logs` (7), `inquiry_histories` (5), `district_indicators` (4), `leadership_qrs` (3), `users` (2), `investor_inquiries` (1), hamda qolgan 14 ta Pro/katalog jadval strukturasi.

## 3. Render Persistent Disk sozlamasi
`render.yaml` ichida quyidagilar belgilangan:
- **Mount Path:** `/var/data` (`sizeGB: 1`, Starter+ plan talab qilinadi)
- **Environment variables:**
  - `DATABASE_URL=sqlite:////var/data/consultant_ai_mirzaobod.db`
  - `UPLOAD_DIR=/var/data/uploads`

## 4. Bosqichma-bosqich migratsiya jarayoni (Deploydan keyin)

### A-qadam. Lokal tekshirilgan snapshot tayyorlash (Git'ga kirmaydi)
```powershell
Set-Location "C:\Users\AliCom\Desktop\CONSULTANT_AI_MIRZAOBOD\backend"
.\.venv\Scripts\python.exe scripts\migrate_sqlite_safe.py verify --db ..\backups\pre_deploy_20261216_192815\backend\consultant_ai_mirzaobod.db
```
So'ng backup `.db` faylini siqilgan vaqtinchalik nusxaga (`backups/consultant_ai_seed.db.gz`) tayyorlash mumkin (faqat lokal mashinada saqlanadi, GitHub'ga yuklanmaydi).

### B-qadam. Render Shell / SSH orqali mavjud holatni tekshirish
Render Dashboard -> Service (`consultant-ai-sr0w`) -> **Shell** (yoki SSH) orqali:
```bash
ls -la /var/data
python backend/scripts/migrate_sqlite_safe.py verify --db /var/data/consultant_ai_mirzaobod.db || true
```
- Agar `/var/data/consultant_ai_mirzaobod.db` hali mavjud bo'lmasa yoki faqat bo'sh/boshlang'ich bootstrap qatori bo'lsa, oldin albatta mavjud fayldan timestamped backup olinadi (`*.pre_restore_*.bak`), hech qachon to'g'ridan-to'g'ri o'chirib tashlanmaydi.

### C-qadam. Backupdan Render Persistent Disk'ga atomik tiklash
Backup `.db` fayli xavfsiz kanal (SSH stdin/pipe yoki vaqtinchalik himoyalangan transfer) orqali `/tmp/mirzaobod_restore.db` ga o'tkaziladi, so'ngra:
```bash
cd /opt/render/project/src
python backend/scripts/migrate_sqlite_safe.py verify --db /tmp/mirzaobod_restore.db
python backend/scripts/migrate_sqlite_safe.py restore \
  --source /tmp/mirzaobod_restore.db \
  --target /var/data/consultant_ai_mirzaobod.db \
  --allow-overwrite-populated \
  --run-init-db
rm -f /tmp/mirzaobod_restore.db
```
Eslatma: agar `/var/data/consultant_ai_mirzaobod.db` allaqachon jonli investor yozuvlariga ega bo'lsa, avval `--verify` bilan tekshirilib, zarur bo'lmasa almashtirilmaydi; almashtirilganda ham skript avtomatik ravishda `/var/data/consultant_ai_mirzaobod.db.pre_restore_<TIMESTAMP>.bak` zaxira faylini yaratadi.

### D-qadam. Tekshiruv va Rollback (Orqaga qaytarish)
1. Tekshiruv:
   ```bash
   python backend/scripts/migrate_sqlite_safe.py verify --db /var/data/consultant_ai_mirzaobod.db
   ```
   `Integrity: ok`, `Tables: 23`, barcha jadval yozuvlari soni va `GET /api/health`, `/api/public/overview` hamda `/admin` kirishi tekshiriladi.
2. Agar muammo chiqsa, rollback:
   ```bash
   python backend/scripts/migrate_sqlite_safe.py restore \
     --source /var/data/consultant_ai_mirzaobod.db.pre_restore_<TIMESTAMP>.bak \
     --target /var/data/consultant_ai_mirzaobod.db \
     --allow-overwrite-populated
   ```
   va Render servisini qayta ishga tushirish (`Restart Service`).
