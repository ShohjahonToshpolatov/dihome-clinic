# DiHome + Agent DVR: Windows uchun o‘rnatish qo‘llanmasi

Bu qo‘llanma **mavjud DiHome klinikasiga bitta reception kamerasini** ulash uchun. Kamera AI’si Agent DVR’da ishlaydi. DiHome hodisa vaqtini, yaqin vaqtdagi qabul/to‘lov yozuvlarini, owner tekshiruvi va izohini saqlaydi.

**Tayyor kod — haqiqiy kamerada sinovdan o‘tgan o‘rnatma degani emas.** Kamerasiz HTTP ulanishi, navbat, qayta yuborish va mavjud ma’lumotlarni saqlab yangilash avtomatik testlarda tekshirilgan. Kamera modeli, rakurs, yorug‘lik, AI aniqligi va Agent DVR litsenziyasi klinikada tekshiriladi.

## 1. Klinikaga borishdan oldin

- Shu repozitoriyning **Code → Download ZIP** nusxasini oling, ZIP ichidan chiqarib qo‘ying. `main` dagi yangilangan nusxa kerak.
- [Agent DVR Windows o‘rnatuvchisi](https://www.ispyconnect.com/download/) va [Node.js](https://nodejs.org/) 24 yoki undan yangi LTS o‘rnatuvchisini tayyorlang. Agent installer qo‘shimcha fayllar, AI esa model yuklaydi: birinchi sozlashda internet bo‘lsin.
- Windows’da administrator huquqi, LAN kabel, kamera/registratorga kirish huquqi kerak.
- DiHome owner loginini va kamera/registrator loginini klinika mas’ulidan joyida oling. Ular bir xil hisob emas.
- Klinikada mavjud server kompyuterini ishlating; yangi ZIP papkasidan bo‘sh klinika yaratib yubormang.
- Dastlab bitta kamera. Ushbu versiya bitta reception kamera ID’sini qabul qiladi. Keyingi kameralar uchun modulni kengaytirish kerak.

To‘ldirish uchun:

| Ma’lumot | Joyida yozing |
|---|---|
| Eski DiHome papkasi | masalan `C:\Users\user\Desktop\dihome-clinic` |
| Hozirgi ishchi baza fayli | server oynasidagi `Database:` yoki oldingi ishga tushirish buyrug‘idan tekshiring |
| DiHome manzili | shu kompyuterda odatda `http://127.0.0.1:5081` |
| Agent DVR manzili | shu kompyuterda odatda `http://127.0.0.1:8090` |
| Registrator/kamera modeli va lokal IP | masalan `192.168.1.100` — faqat namuna |
| Reception kanali / Agent kamera ID | bular boshqa-boshqa raqam bo‘lishi mumkin |
| Agent Commands papkasi | odatda `C:\Program Files\Agent\Commands`, haqiqiy manzilini tekshiring |

## 2. Mavjud DiHome’ni ma’lumotlarni saqlab yangilash

1. Eski ishlayotgan DiHome’da **owner → Sozlamalar → Zaxira nusxasi yaratish**. Nusxani yuklab, alohida disk/fleshkaga ham saqlang.
2. Hozirgi baza nomini tekshiring. Oldingi o‘rnatmada `clinic-counter-live.sqlite` bo‘lgan bo‘lishi mumkin. Yangi kodning standart nomi `clinic-live.sqlite`. **Nomiga qarab taxmin qilmang.**
3. Eski loyiha papkasidagi mavjud `.env` faylini oching. Boshqa sozlamalarni saqlab, quyidagi satrni haqiqiy ishchi bazaga moslang:

   ```dotenv
   CLINIC_MODE=production
   CLINIC_DB_FILE=data/clinic-counter-live.sqlite
   ```

   Yuqoridagi nom faqat eski baza aynan shu bo‘lsa ishlatiladi. Absolyut manzil ham mumkin: `CLINIC_DB_FILE=C:/Users/user/Desktop/dihome-clinic/data/clinic-counter-live.sqlite`. `.env` ni `.env.txt` qilib saqlamang. `CLINIC_OWNER_PASSWORD` ni yangidan qo‘yib bo‘sh baza yaratishga urinmang.
4. DiHome serverining eski konsolida **Ctrl+C** bosing. Agar `DiHomeClinic` scheduled task ishlasa, Task Scheduler’da uni to‘xtating. **Agent DVR yoki mavjud NVR’ni to‘xtatish shart emas.** Boshqa avtomatik qayta ishga tushiruvchi xizmat bo‘lsa, yangilash paytida vaqtincha to‘xtating.
5. **Yangi ZIP chiqarilgan papka** ichida PowerShell ochib, eski o‘rnatma manzilini berib bajaring:

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Update-Clinic.ps1 -ClinicPath "C:\Users\user\Desktop\dihome-clinic"
   ```

   Manzilni o‘zingiznikiga almashtiring. Skript eski kod, `.env` va `data` papkasidan `backups\camera-update-...` zaxirasini yaratadi; keyin faqat kodni yangilaydi. Asl `.env` va `data` ustiga yangi demo yozmaydi. Agar server boshqa portda bo‘lsa, `-HealthUrl "http://127.0.0.1:PORT/api/health"` ni ham ko‘rsating. Skript xato bilan to‘xtasa, xatoni hal qilmasdan davom etmang.
6. **Eski o‘rnatma papkasidagi** `Start-Clinic.cmd` ni oching. Yangi Node.js talab qilinsa o‘rnating. Ishlayotgan bazaning yo‘li konsolda chiqadi.
7. Owner bo‘lib kiring. Eski bemorlar/to‘lovlar joyidaligini tekshiring. Menyuda **Kamera nazorati** chiqadi. Chiqmasa brauzerda **Ctrl+F5** bosing.

**Yangilashdan keyin bemorlar bo‘sh chiqsa:** darhol serverni to‘xtating. Yangi bemor kiritmang. `.env` dagi `CLINIC_DB_FILE` va eski ishga tushirish buyrug‘ini solishtiring. Asl bazani o‘chirmang yoki nomini o‘zgartirmang.

## 3. Agent DVR’ni o‘rnatish va kamerani ulash

1. [Rasmiy Windows installer](https://www.ispyconnect.com/download/) ni ishga tushiring. Windows varianti tanlansin. Docker yoki Linux talab qilinmaydi.
2. Brauzerda `http://localhost:8090` ni oching. Port band bo‘lsa, installer/Agent ko‘rsatgan manzildan foydalaning.
3. Kompyuterni kamera/registrator bilan bir lokal tarmoqqa ulang. LAN kabel ma’qul.
4. **Server → New Device → ONVIF** yoki **Network Camera Wizard**. Lokal IP va qurilma hisobini kiriting. Registratorda kerakli reception kanalini tanlang. Telefon ilovasidagi QR-kodning o‘zi yetmaydi.
5. Topilmasa, modelga mos RTSP manzilini ishlab chiqaruvchi hujjatidan oling; ayrim qurilmalarda RTSP/ONVIF’ni oldin yoqish kerak. Kamera yopiq ishlab chiqaruvchi xizmatiga bog‘langan bo‘lsa, moslikni alohida tekshiring.
6. Birinchi kameraga `Reception` deb nom bering. Kamera tahrir oynasining yuqorisidagi **ID** raqamini yozib oling. Registrator kanal raqamini bu ID o‘rnida ishlatmang.
7. Past sifatli **substream**ni kuzatish/aniqlashga, asosiy oqimni yozuvga tanlang. Mavjud bo‘lsa **Record Raw** ni yoqing.
8. Videolarni bo‘sh joyi bor diskka saqlang. **Server Settings → Storage** orqali maksimal joy va muddatni aniq belgilang. Masalan 50 GB — faqat sinov uchun tanlanadigan limit, uzoq muddatli 24/7 yozuvga yetishi kafolatlanmaydi.
9. **Recording** bo‘limida pilot uchun uzluksiz yozishni yoqing va yozuv haqiqatan paydo bo‘layotganini tekshiring. Faqat hodisaga yozishga o‘tsangiz, hodisadan oldingi/keyingi buffer yetarliligini alohida sinang.
10. Mavjud NVR ham yozayotganini tekshiring. Kamera ulanishlar soni/tarmoq/CPU yetmasa, substreamdan foydalaning va bir kamera bilan yukni o‘lchang.

DiHome videoni o‘z bazasiga ko‘chirmaydi. **Video Agent DVR’da**, hodisa va tekshiruv esa DiHome bazasida saqlanadi. Video saqlash muddati tugasa, eski DiHome hodisasi qolishi mumkin, lekin videosi bo‘lmaydi.

## 4. Reception AI’ni sozlash

Klinikada foydalanish uchun Agent DVR’ning mos biznes litsenziyasi kerak. Tarif va funksiyalarni xariddan oldin [rasmiy narxlardan](https://www.ispyconnect.com/buy) tekshiring. Pul sarflanadigan obuna/API kalitini dastur o‘zi sotib olmaydi.

1. **Camera Edit → Object Recognition**: AI server `Internal`, mos kichik model va `person` obyektini tanlang. Birinchi safar model yuklanadi.
2. **Detector** bo‘limida reception oldidagi hududni belgilang. Eshikdan o‘tuvchi hamma odamni emas, kassirga murojaat qiladigan joyni qamrashga harakat qiling.
3. Kamera odamni aniqlayotganini yorug‘ va odatdagi ish sharoitida tekshiring.
4. Tizimni **Armed** holatga qo‘ying. Agent sozlamalaridagi tilga qarab `person` tegi tarjima qilingan bo‘lishi mumkin; tavsiya etiladigan tegni ro‘yxatdan tanlang.

Bu ulanish uchun OpenAI/Gemini/Claude API majburiy emas va DiHome kamera modulida avtomatik pullik API chaqirig‘i yo‘q. Xohlasangiz, keyinchalik Agent DVR’ning Ask AI qismini alohida sozlaysiz; bulut AI’ga yuborilgan kadrlar provayderga ketadi va API sarfi alohida bo‘ladi.

## 5. DiHome sozlamalari va ulash kaliti

Owner hisobida **Kamera nazorati → Ulash va sozlash**:

- **Agent DVR manzili:** videoni owner qaysi qurilmadan ochsa, o‘sha qurilmadan yetib boriladigan manzil. Bir kompyuterda ishlaganda `http://127.0.0.1:8090`. Boshqa kompyuterdan `http://AGENT-KOMPYUTER-IP:8090` bo‘lishi mumkin. `127.0.0.1` boshqa qurilmada o‘sha boshqa qurilmaning o‘zini anglatadi.
- **Kamera ID:** 3-bo‘limda yozib olingan Agent ID.
- **Kamera nomi:** Reception.
- **Kutish:** boshlanishiga 10 daqiqa; pilot natijasiga qarab 1–120 daqiqa oralig‘ida sozlanadi.
- **Saqlash** ni bosing.
- **Ulash kalitini yaratish / almashtirish** tugmasini bosing. Kalit bir safar ko‘rsatiladi. Uni keyingi skriptga kiriting; GitHub, Telegram yoki chatga yubormang. Yo‘qotsa yangi kalit yarating va bridge sozlashni qayta bajaring.

## 6. Windows bridge’ni bir marta o‘rnatish

**Agent DVR ishlaydigan kompyuterda**, yangilangan DiHome nusxasidagi skriptdan foydalaning. Windows PowerShell’ni **Run as administrator** qilib oching, loyiha papkasiga o‘ting:

```powershell
cd "C:\Users\user\Desktop\dihome-clinic"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Setup-Camera-Bridge.ps1
```

Skript quyidagilarni so‘raydi:

1. **DiHome URL:** ikkisi bir kompyuterda bo‘lsa Enter (`http://127.0.0.1:5081`). Caddy orqali boshqa kompyuterda bo‘lsa to‘g‘ri HTTPS manzil va ishonchli sertifikat kerak. Sertifikat tekshiruvini o‘chirmang.
2. **Camera ID:** Agent’dagi ID.
3. **Commands folder:** haqiqiy Agent o‘rnatma papkasidagi `Commands`. Standart yo‘l topilmasa, Agent Windows xizmatining executable manzilidan aniqlang.
4. **Integration key:** DiHome yaratgan kalit. Kiritish yashirilgan, paste qilib Enter bosing.

Natija:

- `C:\ProgramData\DiHomeCameraBridge` — sozlama, yuboruvchi va navbat. Fayllar SYSTEM, administrator va aniqlangan Agent xizmat hisobiga cheklangan.
- Agent’ning `Commands` papkasida `dihome-person.bat`, `dihome-offline.bat`, `dihome-online.bat` yaratiladi.
- `DiHomeCameraBridge` scheduled task — startup’da va har daqiqada qolgan navbatni qayta yuboradi. Login qilinmaganida ham SYSTEM orqali ishlaydi.
- Skript DiHome URL sog‘ligini tekshiradi; kalitning to‘g‘riligi esa 8-bo‘limdagi haqiqiy yuborish sinovida tekshiriladi.

Agent maxsus xizmat hisobi orqali ishlasa, skript aniqlagan hisobga papka ruxsati berilganini tekshiring. Task Scheduler → `DiHomeCameraBridge` → Last Run Result odatda `0x0`. Bridge faqat navbatni yuboradi; u Agent DVR’ni yoki klinika serverini ishga tushirmaydi.

## 7. Agent DVR’da uchta Action qo‘shish

Reception kamerasi → **Edit → Actions → Add**. `Then → Execute Command` fayllari chiqmasa, Agent UI’ni yangilang; yangi command fayllari tanilib bo‘lmagan bo‘lsa Agent xizmatini mos vaqtda qayta ishga tushiring.

| If | With tag | In Zones | Repeat Timeout | Then / File | Parameters |
|---|---|---|---|---|---|
| AI: Object Found | `person` (Agent tilidagi teg) | reception hududi | pilotda 60 soniya | Execute Command / `dihome-person` | bo‘sh |
| Source Disconnected | bo‘sh | bo‘sh | 60 soniya | Execute Command / `dihome-offline` | bo‘sh |
| Source Reconnected | bo‘sh | bo‘sh | 60 soniya | Execute Command / `dihome-online` | bo‘sh |

Fayl ro‘yxatida `.bat` qo‘shimchasiz ko‘rinishi mumkin. Buyruqlarga `{NAME}`, kamera paroli yoki boshqa matn qo‘shmang: kamera ID o‘rnatish paytida allaqachon yozilgan.

**60 soniya faqat takroriy signalni kamaytiradi. Bu unique odam sanagich emas:** bir odam keyin yana hodisa chiqarishi, yaqin kelgan ikki odam bitta hodisaga tushishi mumkin. Signalni tashriflar soni deb hisobot bermang. Uzoq turish hodisasiga ehtiyoj bo‘lsa, pilotda `AI: Loiter Detected` ni sinash mumkin, lekin bir paytda ikki person action yoqib dublikat qilmang.

## 8. Ishlayotganini tekshirish — topshirishdan oldin

1. **Kamerasiz UI sinovi:** DiHome → Kamera nazorati → Ulash va sozlash → Kamerasiz sinov hodisasi. `SINOV` belgisi bilan chiqadi. Sinovlar real umumiy sonlarga va Telegramga qo‘shilmaydi.
2. **Bridge sinovi:** Agent Commands papkasidagi `dihome-person.bat` ni bir marta oching. Bu kamera aniqlamagan, o‘zingiz yuborgan **real endpoint sinovi**; dashboardda “Sinov yuborildi” deb izohlang. UI’dagi SINOV tugmasidan farqli ravishda Telegram chiqishi mumkin.
3. DiHome’da hodisa ko‘rinishi kerak. Kamera ID va Toshkentdagi vaqtni tekshiring. `status.txt` oxirida `delivered` bo‘lsin. `pending; HTTP 401` kalit noto‘g‘ri/eskirganini bildiradi.
4. **Haqiqiy kamera sinovi:** reception oldida turing. Agent’da AI aniqlashi, Action ishlashi va DiHome’da yangi hodisa paydo bo‘lishini tekshiring. Repeat Timeout tugashini kuting.
5. Kutish vaqtini sinov uchun 1 daqiqaga qo‘ysangiz, keyingi yaratilgan hodisa 1 daqiqadan keyin “Tekshirish kerak” bo‘ladi. Background tekshiruv har 30 soniyada, ochiq dashboard yangilanishi har 15 soniyada. Eski hodisalar o‘zining avvalgi kutish muddatini saqlaydi.
6. Shu vaqtda test qabul/to‘lov kiritilsa, “Yaqin vaqtdagi yozuvlar”da chiqishini tekshiring. Moliya sinovini ishchi bazaga soxta to‘lov yozib qilmasdan, alohida demo bazada bajaring.
7. **Shu vaqt videosini ochish**: Agent DVR Timeline’da hodisadan 1 daqiqa oldin boshlab, kutish muddati tugaganidan 1 daqiqa keyingacha interval ochiladi. Kerakli kamera va yozuvni tanlang. Bu to‘g‘ridan-to‘g‘ri MP4 fayl emas; Agent loginini so‘rashi mumkin.
8. **Tekshirildi** yoki **Sabab bilan izohlash** tugmasi bilan izoh kiriting. Izoh va owner qarori auditda qoladi; bu tugma avtomatik “o‘g‘rilik tasdiqlandi” degani emas.
9. Kamera vaqtincha uzilganda, keyin ulanganda ikkala hodisa kelishini tekshiring. Uzilish action’i Agent ishlayotganidagina yuboriladi. Kompyuterning o‘zi o‘chsa, uzilish xabari kafolatlanmaydi; bu tizim tashqi uptime monitoringi emas.
10. **DiHome’ni qisqa to‘xtatib**, bitta test event yuboring, keyin DiHome’ni qayta yoqing. Bridge navbatidagi JSON keyingi daqiqada yuborilib, eski hodisa vaqti saqlanishini tekshiring. Agent DVR shu payt yozishda davom etsin.

Sinovdan keyin kutish muddatini ish uchun tanlangan qiymatga, masalan 10 daqiqaga qaytaring. Kamida bir ish kuni davomida noto‘g‘ri signallarni kuzatib, hudud va AI sozlamalarini tuzating.

## 9. Telegram va owner hisobotlari

DiHome’dagi mavjud Telegram bot integratsiyasi ishlatiladi. Alohida yangi bot shart emas.

- Mavjud `.env` da `CLINIC_TELEGRAM_TOKEN` va `CLINIC_TELEGRAM_BOT_USERNAME` ni o‘z serverida sozlang, serverni qayta ishga tushiring.
- Owner o‘z Telegram hisobini DiHome integratsiyalar bo‘limidagi mavjud bir martalik ulash jarayoni orqali ulaydi. [Mavjud Telegram qo‘llanmasi](../Telegram-qollanma.md) fayli nusxangizda bo‘lmasa, README va integratsiyalar bo‘limidagi ko‘rsatmalarni ishlating.
- Kutish muddati tugagan real person hodisasi va kamera uzilishi uchun ownerga xabar ketadi. Xabarda hodisa vaqti Toshkent vaqti bilan bor; bemor ma’lumotlari yuborilmaydi.
- DiHome internetga chiqolmasa, Telegram kechikadi; dashboard lokal ishlayveradi. Mavjud bot yetkazish mexanizmida urinishlar cheklangan; eski xabarlarni cheksiz yetkazishga kafolat yo‘q.
- Telegramdan DiHome’ni ochish tugmasi faqat `CLINIC_PUBLIC_URL` orqali to‘g‘ri HTTPS manzil sozlangan bo‘lsa keladi. Tashqaridan ishlaydigan manzil bo‘lmasa, xabarni olib, dashboardni klinika tarmog‘idan ochasiz.
- Dashboardda sana va holat filtrlari, CSV eksport bor. Oxirgi 500 hodisa chiqariladi; eski sana oralig‘ini filtrlang. Bu hodisalar hisoboti, unique bemorlar yoki pul yo‘qotish summasi hisoboti emas.

## 10. Kompyuter qayta yoqilganda

1. Windows’da elektrga ulanganda **Sleep → Never**. Monitor o‘chishi mumkin. Laptop qopqog‘i yopilganda sleep bo‘lsa, alohida sozlang.
2. `services.msc` da Agent DVR xizmati o‘rnatilgan va **Automatic** holatda ekanini tekshiring. Boshqa startup usuli allaqachon bo‘lsa, dublikat qilmang.
3. DiHome uchun mavjud ishonchli startup bo‘lsa, undan foydalaning. Bo‘lmasa, ishlab turgan **production** klinika tekshirilganidan keyin administrator PowerShell’da:

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Install-Clinic-Autostart.ps1
   ```

   `DiHomeClinic` scheduled task SYSTEM orqali startup’da ishga tushadi. `Node.js` executable yo‘li va loyiha shu joyda qolishi kerak. Server jurnali `private\logs` da. Skript hozirgi serverni to‘xtatmaydi yoki bo‘sh baza yaratmaydi. Unga qo‘shimcha konsol serveri bir vaqtda ishga tushirilmasin.
4. Kompyuterni nazorat ostida qayta yoqing. **Windows loginidan oldin ham** xizmat/task ishga tushishi kerak. Qayta kirgach Agent va DiHome health’ini, video yozuvi va person event’ni yana sinang.
5. Elektr o‘chganda ishlash kerak bo‘lsa, kompyuter, router/switch va kameralar/NVR uchun mos UPS ham kerak. Kompyuter o‘chgan paytdagi kadrlarni bu bridge keyin qayta tahlil qilmaydi.

## Muammo bo‘lsa

| Belgisi | Tekshirish |
|---|---|
| localhost:8090 ochilmaydi | Agent xizmati, haqiqiy port, installer xatosi |
| Kamera yo‘q | Bir tarmoq/VLAN, IP, login, RTSP/ONVIF, registrator kanali |
| Tasvir bor, AI yo‘q | Litsenziya, model yuklanganmi, person, hudud, Armed |
| Agent aniqlaydi, DiHome’da yo‘q | Execute Command, haqiqiy Commands papkasi, to‘g‘ri kamera ID, bridge status/queue |
| HTTP 401 | DiHome kaliti almashtirilgan/noto‘g‘ri; Setup-Camera-Bridge’ni yangi kalit bilan qayta bajaring |
| HTTP 400 | Kamera ID, ikkala kompyuterning soati, 7 kundan eski hodisa; `rejected` papkasini tekshiring |
| HTTP 409 | Bir event ID boshqa payload bilan yuborilgan; normal yuboruvchi har hodisaga yangi ID beradi |
| HTTP 0 yoki 5xx | DiHome server/tarmoq/sertifikat; navbat saqlanadi, har daqiqada qayta urinadi |
| Video yo‘q | Agent yozuv yoqilganmi, disk to‘lganmi, yozuv allaqachon o‘chganmi, vaqt/UTC+5 |
| Kassir kompyuteri sekin | Bitta kamera, past sifatli substream, kichik AI model, Record Raw; Task Manager’da CPU/RAM/diskni kuzating |
| Boshqa PC/telefonda video link ishlamaydi | `127.0.0.1` o‘rniga Agent PC lokal IP, ruxsatlar va Windows Private-network firewall |
| Restartdan keyin ishlamaydi | services.msc, DiHomeClinic/DiHomeCameraBridge tasks, loyiha va Node yo‘llari |

Navbat: `C:\ProgramData\DiHomeCameraBridge\queue`; HTTP 400/413/415 hodisalari `rejected`ga ko‘chadi. 401, 409 va tarmoq xatolari navbatda qoladi. Server kelajakdan 2 daqiqadan ortiq yoki 7 kundan eski hodisani qabul qilmaydi. Katta navbat diskda joy oladi; uzilishni tuzating. `.json` fayllar yoki kalitlarni GitHub’ga yuklamang.

Rollback: DiHome’ni to‘xtating; yangilash zaxirasidagi `src`, `public`, `scripts`, `package.json`, `package-lock.json` va `.env`ni oldingi joyiga qaytaring. `data`ni avtomatik tiklamang — yangilanishdan keyingi haqiqiy yozuvlarni yo‘qotishingiz mumkin. Avval joriy bazaning alohida nusxasini saqlang. Kamera jadvallari qo‘shimcha; eski moliya yozuvlari o‘zgartirilmaydi.

Bridge’ni to‘xtatish uchun Agent’dagi uchta Action’ni o‘chiring va Task Scheduler’dagi `DiHomeCameraBridge` task’ni disable qiling. `DiHomeClinic`ni disable qilish kamera integratsiyasidan tashqari klinika serverining startup’ini ham to‘xtatadi.

## Nimalar avtomatik aniqlanmaydi

- Pul miqdori, banknotani yashirish, o‘g‘rilik yoki odamning niyati aniqlanmaydi.
- Kamera odamining kimligi DiHome bemoriga avtomatik bog‘lanmaydi.
- Kassa yozuvi hodisadan **2 daqiqa oldin → kutish muddati tugaguncha** qidiriladi. Qabul uchun `appointments.created_at`, to‘lov uchun `payments.created_at` olinadi; qaytarim va bekor qilingan qabullar nomzodga kiritilmaydi. Eng ko‘pi bilan 20 yaqin yozuv ko‘rsatiladi.
- Yaqinda to‘lov borligi tasdiq emas; yozuv yo‘qligi ham o‘g‘rilik isboti emas. Hamroh, xodim, oldin yozilgan qabul yoki avans bo‘lishi mumkin. Owner video bilan tekshiradi.
- DiHome yoki kamera o‘chiq paytdagi yetishmagan video qayta tiklanmaydi. Faqat bridge allaqachon qabul qilib navbatga yozgan event qayta yuboriladi.

## Texnik ulanish va testlar

Owner API: `GET /api/camera`, `POST /api/camera/config`, `/api/camera/token`, `/api/camera/demo`, `/api/camera/review`, `GET /api/camera/export`. Bular odatdagi owner sessiyasi va POST’da CSRF bilan ishlaydi.

Bridge: `POST /api/camera/events`, `Content-Type: application/json`, `Authorization: Bearer <KEY>`:

```json
{"event_id":"unique-stable-id-for-retries","camera_id":"1","type":"person","occurred_at":"2026-12-26T07:32:18.000Z"}
```

`type`: `person`, `offline`, `online`. Takroriy aynan bir event 200, yangi event 201; bir ID o‘zgartirilgan payload bilan 409. Kalit bazada hash holida, mahalliy bridge’da cheklangan faylda saqlanadi. Endpoint URL’iga kalit qo‘yilmaydi. Internetga port ochish shart emas.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run check
```

Rasmiy manbalar: [kamera qo‘shish](https://www.ispyconnect.com/docs/agent/adding-cameras), [Actions va Execute Command](https://www.ispyconnect.com/docs/agent/actions), [Timeline URL parametrlari](https://www.ispyconnect.com/docs/agent/integrations), [AI](https://www.ispyconnect.com/docs/agent/ai-config), [disk limitlari](https://www.ispyconnect.com/docs/agent/storage).
