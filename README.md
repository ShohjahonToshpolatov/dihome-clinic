# DiHome 0.13.0 — AI Kassa nazorati

[Windows EXE’ni yuklash](downloads/DiHome-AI-Cash-Monitor-Setup.exe) · [O‘rnatish va aniq imkoniyatlar](docs/AI-CASH-013.md)

Mahalliy ko‘p kadrli pul/karta tahlili, CRM to‘lovlarini solishtirish va owner tekshiruv paneli. Birinchi o‘rnatishda model yuklanadi, kamera hududi owner tomonidan belgilanadi. Haqiqiy kamera aniqligi joyida sinovdan o‘tkazilishi kerak.

**Oldingi Windows EXE:** [DiHome-Clinic-Setup.exe](downloads/DiHome-Clinic-Setup.exe?raw=true) · **[Klinikada o‘rnatish yo‘riqnomasi](docs/YAKUNIY-KLINIKA.md)**. Mavjud bazadagi shifokor/xizmat/narxlar saqlanadi. Alohida belgi va tasdiq bilan test bemorlar zaxiralangan yangi nusxadan tozalanadi; asl baza qoladi. 80 mm logotipli chek, Node/Caddy startup va ixtiyoriy kamera ulanishi mavjud. Kamera litsenziya/modeli va haqiqiy qurilma sinovi joyida yakunlanadi. Keyingi oddiy ochish faqat ishga tushiradi; sozlash uchun `/setup`.

**0.10.0 — [Reception yozuvi nazorati](docs/RECEPTION-YOZUV-NAZORATI.md):** odam hodisasidan keyin yangi bemor/qabul yozuvi topilmasa, admin dashboardida vaqti bilan tekshirish signali chiqadi. To‘lovning o‘zi ro‘yxatga olish hisoblanmaydi; yaqin yozuv shaxsni avtomatik tasdiqlamaydi. Ruscha `человек` alertlari ham import qilinadi. Installer mavjud Agent kamera ID’sini RTSP/AI/yozuv sozlamalariga tegmasdan ulaydi. Jonli video emas, haqiqiy person alerti joyida sinalishi kerak.

**0.11.0 — [ikki kamera EXE](downloads/DiHome-2-Cameras-Setup.exe?raw=true) · [yo‘riqnoma](docs/IKKI-KAMERA.md):** mavjud D15 va avtomatik qo‘shiladigan D24. 5 daqiqalik reception tekshiruvi; kassa odam hodisalari alohida. Pul/karta uzatish yoki o‘g‘rilikni aniqlash qo‘shilmagan. Model va lokal person alert qoidasini joyida tekshirish/yakunlash kerak.

**0.12.0 — [avtomatik hodisalar EXE](downloads/DiHome-Auto-Cameras-Setup.exe?raw=true) · [qadamlar](docs/AUTO-012.md):** Agent objectfound/person hodisalarini lokal CRM’ga bevosita yuboradigan qoida avtomatik yaratiladi, 60 soniyalik davomli faollik va 5 daqiqalik yozuv tekshiruvi. Pul/karta aniqlash modeli yo‘q; haqiqiy kameralar bilan sinov zarur.

**Installer 0.9.1:** kamera o‘chiq bo‘lsa RTSP/kamera hisobi/Agent DVR talab qilinmaydi; CRM va chek alohida yangilanadi. Yetishmagan maydon aniq ko‘rsatiladi. Hozirgi server URL’i `https://192.168.1.69`; sodda bir saytli Caddy konfiguratsiyasining eski IP’si zaxira va validatsiya bilan moslanadi, original CA saqlanadi. Yangi yuklangan EXE’ni `/setup` bilan oching.

**0.7.0 — Windows kamera nazorati:** Agent DVR’dan reception hodisalari, owner dashboardi, vaqt bo‘yicha video oynasi, qabul/to‘lov nomzodlari, izohli tekshiruv, CSV va mavjud Telegram botiga xabarlar. Bir reception kamerasi uchun. Kamera ulash va AI sozlash joyida bajariladi; avtomatik o‘g‘rilik xulosasi chiqarilmaydi.

- **[Klinikada tezkor ketma-ketlik](docs/KLINIKADA-TEZKOR.md)**
- **[Batafsil Windows o‘rnatish va muammolarni hal qilish](docs/AGENT-DVR-WINDOWS.md)**
- Mavjud klinikaga yangilash: `scripts/Update-Clinic.ps1` — eski `.env` va `data`ni saqlaydi, zaxira oladi. Asl baza manzilini avval `CLINIC_DB_FILE` orqali belgilang.
- Agent ulanishi: `scripts/Setup-Camera-Bridge.ps1` — lokal navbat, qayta yuborish va startup task. Kalitni owner dashboardidan yarating. O‘rnatish skriptlari kompyuterda o‘zingiz bajarganingizdagina o‘zgarish qiladi.

**Yangi kompyuterga clone qilish:** [kodni olish va ishga tushirish](docs/CLONE-VA-ISHGA-TUSHIRISH.md). Repository kodni saqlaydi; haqiqiy baza va maxfiy sozlamalar alohida ko‘chiriladi.

**0.6.1:** Klinikadan yuborilgan rasmga mos 4 bo‘lim va narxi tasdiqlanishini kutayotgan 7 konsultatsiya qo‘shildi. Sozlamalar → Narx kutilayotgan xizmatlar. Tafsilot: `DiHome-yonalishlar.md`.

**0.6.0:** Kassir / registrator yagona paneli, kassirda to‘liq to‘lov va batafsil o‘zgarmas chek. Amaldagi qo‘llanma: `DiHome-toliq-foydalanish-yoriqnomasi.md`; yangilanish: `DiHome-kassir-registrator.md`.

**0.5.1:** Gemini 3.5 Flash-Lite real API orqali ulandi; DeepSeek kaliti saqlangan, balans 0 va pulli zaxira o‘chiq. 134 avtomatik test o‘tdi. Kalitlar .env faylida, Git/Docker konteksti/manba arxiviga kiritilmaydi.

**0.5.0 yangilanish — 133 avtomatik test o‘tdi:** rolga mos AI yordamchi va ichki qo‘llanma qo‘shildi. Kalitsiz mahalliy qo‘llanma ishlaydi; Gemini va alohida yoqiladigan DeepSeek zaxirasi uchun .env sozlamalari bor. Provayder kalitlari faqat mahalliy .env da, manba arxivida yo‘q. To‘liq foydalanish: `DiHome-toliq-foydalanish-yoriqnomasi.md`; ulash: `AI-yordamchi-qollanma.md`. Quyida avvalgi modullar tafsiloti.

**DiHome Medical Hospital — klinika boshqaruvi, mahalliy pilot**

Manzil: http://localhost:5081

**Yangi standart ishchi rejim:** yangi o‘rnatishda demo bemorlar, to‘lovlar, palatalar va xodimlar yaratilmaydi. Avval `.env.example` faylidan `.env` nusxasini yaratib, `CLINIC_MODE=production` va o‘zingiz tanlagan kamida 12 belgili `CLINIC_OWNER_PASSWORD` parolini belgilang. Owner login: `admin`. `data/clinic-live.sqlite` mustaqil ishchi baza; eski `data/clinic.sqlite` o‘chirilmaydi. Mavjud real bazani avtomatik almashtirmang. Batafsil: [ISHCHI-REJIM.txt](ISHCHI-REJIM.txt). Quyidagi demo hisoblar faqat alohida `CLINIC_MODE=demo` rejimida ishlaydi.

Node.js 24 yoki undan yangi versiya kerak. Excel eksporti uchun paketlar `package-lock.json` bo‘yicha o‘rnatiladi. Yangi nusxada avval `npm ci --omit=dev` bajaring; `Start-Clinic.cmd` yetishmayotgan paketlarni birinchi ishga tushishda o‘zi o‘rnatadi. Buning uchun internet kerak, keyingi mahalliy ishda internet talab qilinmaydi. Docker majburiy emas. `Start-Clinic.cmd` ni oching yoki loyiha papkasida `npm start` buyrug‘ini bajaring. Server dastlab faqat shu kompyuterning `127.0.0.1` manzilida ishlaydi.

**Hisoblar**

Joriy D diskdagi o‘rnatmada shaxsiy hisoblar yoqilgan, xo‘jayin `owner`, umumiy `admin` faolsiz. Quyidagi Demo2026! qoidasi faqat manba arxividan yangi, bo‘sh baza bilan ishga tushiriladigan demo uchun. Joriy login/parollar manba arxiviga kiritilmagan.

Barcha namunaviy hisoblarning dastlabki paroli: `Demo2026!`.

| Kirish nomi | Vazifasi |
| --- | --- |
| admin | Barcha demo modullari, sozlamalar, xodimlar, zaxira |
| manager | Reception, palata, moliya, oshxona, ombor va hisobotlar |
| reception | Kassir / registrator: bemor, qabul, to‘lov, chek, bron |
| doctor | LOR shifokori; o‘z qabullari va tegishli bemor kartalari |
| doctor2 | Xidoyat Ashrapovna — katalog profili |
| cardiolog | Mukaddas Arzikulov — foydalanuvchi tasdiqlagan kardiolog |
| surgeon | Abdullayev Dilmurod Abdullayevich — katalog profili |
| phlebologist | Anartayev Boburmirzo — katalog profili |
| anesthesiologist | Atakulov Zaynobidin — katalog profili |
| laboratory | Sotiboldiyev Durbek, laboratoriya ish ro‘yxati — katalog profili |
| diagnostics | UZI/diagnostika mutaxassisi — namuna |
| nurse | Bemorlar, statsionar va ombor sarfi |
| cashier | Kassir / registrator: bemor, qabul, to‘lov, chek, bron |
| kitchen | Oziq-ovqat ombori, retsept, ishlab chiqarish va shaxssiz parhez sonlari |

Parollar ochiq ko‘rinishda bazada saqlanmaydi. Demo hisoblar haqiqiy klinikaga o‘tkazish uchun tayyor kirish rekvizitlari hisoblanmaydi; real xodimlar uchun alohida hisoblar va parollar belgilanadi.

**DiHome moslashtirishi**

Nom, manzil va telefon klinika profiliga kiritildi. Logotip shu dastur uchun chizilgan SVG belgi, klinikaning rasmiy logotipi deb tasdiqlanmagan. 14 bo‘lim katalogi bor. Mukaddas Arzikulov nomi foydalanuvchi topshirig‘i bilan kiritildi; uning ish soati va narxi hozircha sozlanadigan boshlang‘ich qiymat. Boshqa shifokorlar va 19 UZI/diagnostika narxi avvalgi ochiq katalog tadqiqotidan olingan. Interfeysda katalog, namuna va tasdiqlash holati ajratilgan. Eski davrdagi shifokorlar avtomatik qo‘shilmagan.

Dastlabki 8 yotoq, palata tariflari, mahsulotlar, laboratoriya tariflari va umumiy xodimlar demo hisoblanadi. DiHome’ning haqiqiy yotoq soni yoki rasmiy narxnomasi deb qabul qilinmaydi. Eski SH karta raqamlari saqlanadi; yangi kartalar DH bilan boshlanadi.

**Yangi klinik va kassa jarayonlari**

- Bo‘lim → shifokorni tanlash → qabul; shifokorning soati va hafta kunlari nazorat qilinadi. Vaqt to‘qnashuvi bloklanadi, kutayotgan qabulni ko‘chirish mumkin.
- Sababli bekor qilish xizmat haqini tarixdan o‘chirmaydi: administrator/rahbar uni bekor qilingan deb belgilaydi. Avval to‘langan pul bemor avansiga qaytadi; qaytarim alohida operatsiya. Yakunlangan ko‘rik qayta navbatga qo‘yilmaydi.
- Laboratoriya/UZI yo‘llanmasi, avtomatik xizmat hisobi, mas’ul mutaxassis, namuna olish holati, ko‘rsatkichlar va xulosa. Natijani tuzatishda sabab va oldingi nusxalar saqlanadi. Analizator ulanmagan: mutaxassis o‘zi kiritadi.
- Bemor kartasida tibbiy yozuvlar, bosim, puls, harorat, SpO2, vazn va dorilar tayinlovi. Yozuv o‘zgartirilsa oldingi ko‘rik nusxasi bazada qoladi. Tizim mustaqil tashxis yoki dori tavsiyasi bermaydi.
- Kassa smenasini ochish/yopish; boshlang‘ich pul, naqd tushum, qaytarim, naqd xarajat, hisobdagi va sanalgan pul farqi. Kassir to‘lovdan oldin smena ochadi; farq bo‘lsa sabab kiritadi.
- To‘lovga noyob DH raqamli kvitansiya. Yangi to‘lovdagi klinika, bemor, xizmat va qoldiq ma’lumotlari o‘zgarmaydigan nusxaga yoziladi. Avvalgi demo to‘lovlaridan olingan hujjatda qayta tiklangan nusxa belgisi bor.
- 58 mm, 80 mm va A4/PDF uchun alohida chop etish sahifalari; qabul taloni, tahlil/UZI natijasi va retsept blanki. Chop etish brauzerning Print / Save as PDF oynasi orqali bajariladi. Fizik printer va fiskal qurilma sinalmagan; ichki kvitansiya fiskal chek emas.
- Shifokor, laborant, diagnostika mutaxassisi, hamshira va kassirning alohida huquqlari. Registrator tahlil xulosasi, tayinlov va klinik yozuvlarni ko‘rmaydi. Shifokor tegishli bemorlar bilan ishlaydi; oshxona shaxssiz parhez sonini oladi.
- Xodim profili, bo‘lim, ish soati/kunlari, faolligi va xizmat turini/narxini sozlash. Narxni qo‘lda tasdiqlash yangi hisobga ta’sir qiladi, eski hisob summasini o‘zgartirmaydi.

**Ishlaydigan asosiy qismlar**

- Bemor ro‘yxati, qidiruv, noyob karta raqami va kontaktlarni tahrirlash.
- Qabulga yozish, shifokor jadvali, bir vaqtga ikki qabul tushishini bloklash.
- Shikoyat, anamnez, tashxis, davolash rejasi va parhez yozuvi; shifokor o‘z qabulini tahrirlaydi.
- Yotoq bron qilish va bekor qilish, yotqizish, palatani almashtirish, chiqarish. Ustma-ust bronlar tranzaksiya ichida tekshiriladi.
- Yotoqning kunlik narxi, har bir palatada o‘tgan kunlar va narxning yotqizish paytidagi nusxasi. Yangi tarif amaldagi yotish hisobini o‘zgartirmaydi.
- Xizmat haqi, to‘lov/depozit, qaytarim, qarz va qolgan avans. Bir xil to‘lov so‘rovi qaytarilsa, ikki marta yozilmaydi.
- Ombor kirimi, uchta kasrgacha miqdor, o‘rtacha kirim narxi, minimal qoldiq, bemorga dori/material sarfi va ixtiyoriy narx qo‘shish.
- Retseptga bir porsiyalik mahsulot miqdori, porsiyalar soni bo‘yicha sarf, umumiy va bir porsiya tannarxi. Mahsulot yetishmasa, hech bir ingredient sarflanmaydi.
- Kommunal, ish haqi, ijara, ta’mirlash va boshqa xarajatlar. Ombor xaridi xarajatga avtomatik yoziladi; taom tayyorlash uni qayta xarajatga yozmaydi.
- Sana oralig‘i bo‘yicha pul oqimi va to‘lov usullari hisoboti. Buxgalteriya foydasi alohida tushuncha; dashboarddagi ko‘rsatkich pul oqimidir.
- Sozlamalar, yangi xodimlar, xizmat narxlari, harakatlar jurnali, CSV eksport, chop etish va SQLite zaxira nusxasi.
- English, Русский, o‘zbek lotin, o‘zbek kirill, Ş/Ç/Ō/Ğ yozuvidagi variant. Tanlov brauzerda saqlanadi. Bemor va tibbiy yozuvlar tarjima qilinmaydi.

**Hisoblash qoidalari**

Valyuta UZS; summalar butun so‘mda saqlanadi. Ombor miqdori mingdan bir birlikda butun son sifatida saqlanadi: masalan, 1 kg = 1000. Sana va kunlik hisobotlar Toshkent vaqti bo‘yicha ishlaydi.

Palata hisobi kalendar kunlariga asoslanadi: kirish sanasi va chiqish sanasi farqi olinadi; o‘sha kuni chiqsa, kamida bir kun hisoblanadi. Bir kun ichidagi ko‘chirishda kunlar ikki marta hisoblanmaydi. Soatbay tarif hozir yo‘q. Yotoq haqi chiqishda hisobga yoziladi, chiqishgacha alohida dastlabki hisob ko‘rsatiladi. Oddiy xodim to‘lanmagan bemorni chiqara olmaydi; rahbar/administrator qarzga chiqarishni aniq belgilashi mumkin. Qaytarim faqat sarflanmagan avansdan beriladi.

**Ma’lumot va zaxira**

Asosiy baza: `data/clinic.sqlite`. Ishlab turgan SQLite’ning faqat asosiy faylini oddiy nusxalash o‘rniga Sozlamalar → Zaxira olish orqali yaxlit nusxa oling. Nusxalar `backups/` papkasiga yoziladi va interfeysdan yuklanadi.

Tekshirish: `node src/verify.mjs`.

Alohida nusxani tekshirish: `node src/verify.mjs D:/ShifoClinic/backups/nusxa.sqlite`.

Tiklash uchun server to‘xtatiladi, joriy baza alohida saqlanadi, tanlangan tekshirilgan nusxa `data/clinic.sqlite` o‘rniga qo‘yiladi. Mos kelmaydigan eski `-wal`/`-shm` fayllarini qoldirmaslik kerak. Nusxa tiklangach barcha sessiyalar bekor qilinishi va natija tekshirilishi lozim. Hozir bir tugmali avtomatik tiklash yo‘q; mavjud bazani tasodifan almashtirishdan saqlanish uchun bu operator ishi sifatida qoldirilgan.

**Tekshirish natijasi**

0.4.0 CRM yangilanishi va to‘lov oynasi tuzatishida 117 avtomatik test o‘tdi. Bemor + ko‘p xizmatli tashrif + qisman to‘lov bir shaklda, shifokor tarifi, qayta kelishlar, shifokor kesimidagi hisobot va XLSX eksport qo‘shildi. Telegram ulanishi sun’iy transport bilan tekshirildi; haqiqiy token va HTTPS hali qo‘yilmagan. Joriy mobil qayta sinovda brauzer o‘lchamni qo‘llamadi. Avvalgi 0.3.0 moslashtirishida brauzerda kardiolog → laboratoriya → UZI → kassir → 610 000 so‘mlik demo kvitansiya jarayoni bajarildi. Bemor DH-00008 hisobida qarz va avans 0, smena farqi 0. Avvalgi 0.3.0 versiyada besh til, 375 px sahifa kengligida mobil ko‘rinish va konsol xatolari tekshirildi; 0.4.0 da besh til va ikkala rolning konsoli qayta tekshirildi. Bu real klinika yuklamasi yoki fizik qurilma sinovi emas.

**Dasturchi uchun**

`npm test` — avtomatlashtirilgan testlar.

`npm run check` — JavaScript sintaksisi.

`src/profile.mjs` — DiHome katalogi va sxema migratsiyasi. `public/operations-ui.mjs` — klinik/kassa oynalari. `public/documents.mjs` va `public/print.css` — blanklar. `src/clinic.mjs` — tranzaksiyalar, ma’lumotlar va biznes qoidalar. `src/server.mjs` — HTTP, sessiya, huquqlar va API. `public/app.mjs` — ekranlar va shakllar. `public/i18n.mjs` — tillar. `public/style.css` — moslashuvchan dizayn.

Tashqi kutubxona va pullik API ishlatilmaydi. `Dockerfile` va `compose.yaml` boshqa kompyuterda konteyner orqali ishga tushirish uchun berilgan; mahalliy demo bevosita Node.js’da sinalgan. Konteynerda eski mahalliy ma’lumotlar avtomatik ko‘chmaydi: uning o‘z named volume bazasi bo‘ladi. Bu joylashtirish konfiguratsiyasi ushbu sessiyada konteyner qurib sinalmagan.

**Haqiqiy klinikaga topshirishdan oldingi ishlar**

Bu mahsulot ishlaydigan mahalliy pilot. Operatsion blok, anesteziya protokollari, tunu kun murakkab navbatchilik, epikriz/SSV tasdiqlagan hujjatlar, sug‘urta, shifokor ulushi/maosh hisobi va to‘liq buxgalteriya alohida modullar sifatida qurilmagan. Klinika xodimlari bilan qabul sinovi, real narx/parhez/rol qoidalarini kelishish va tibbiy atamalar tarjimasini ko‘rib chiqish kerak. Soatbay palata, laboratoriya analizatorlari/PACS va DICOM, fiskal kassa, Click/Payme, SMS/Telegram, hujjat-fayl biriktirish, dorilarning partiya/yaroqlilik muddati va to‘liq buxgalteriya integratsiyalari hozir yo‘q. Klinikaga tayyor ishlab chiqarish tizimi deb topshirilmaydi.

Real ishga o‘tishda server, HTTPS, tarmoq kirishi, individual hisoblar, sessiyalar, avtomatik tashqi zaxira, tiklash mashqi va kutilgan yuklama tekshiriladi. Bu ishlar mahalliy demo xarajatiga qo‘shilgan deb hisoblanmasin. Klinika faoliyatiga tegishli rasmiy talablar va kerakli tibbiy shakllar klinika bilan alohida aniqlanadi.


**Shaxsiy hisoblar va xo‘jayin nazorati — yangilanish**

Joriy mahalliy nusxada 14 faol hisobning har biriga alohida parol berildi. Xo‘jayinning logini **owner**. Eski umumiy `admin / Demo2026!` hisobi faolsiz; qolgan xodimlarning ham eski umumiy paroli almashtirildi. Login va boshlang‘ich parollar faqat `DiHome-hisoblar-maxfiy.md` faylida va kompyuterdagi himoyalangan mahalliy nusxada. Ular manba arxiviga kiritilmagan.

13 xodim birinchi kirishda vaqtinchalik parolini kamida 12 belgili, oldingisidan farqli parolga almashtiradi. Shu vaqtgacha bemor va moliyaviy ma’lumotlar API orqali ham yopiq. Xo‘jayin yangi vaqtinchalik parol bersa, eski sessiyalar tugaydi. Parol bir marta ko‘rsatiladi; keyinchalik bazadan ochiq shaklda olinmaydi. Egasi saqlagan boshlang‘ich ro‘yxat xodim parolni almashtirgach o‘sha xodim uchun eskiradi.

Kassir va manager pul qaytarish yoki xarajat yozish uchun sababli so‘rov yuboradi. Xo‘jayin tasdiqlaydi yoki sabab bilan rad etadi. Tasdiqlangandan keyin so‘rov egasi operatsiyani bajaradi. Tasdiq bemor, summa, usul va boshqa so‘rov ma’lumotlariga bog‘langan; boshqa summa bilan bajarib bo‘lmaydi. Bir so‘rov ikki marta hisoblanmaydi. Naqd pul yetishmasa operatsiya bajarilmaydi va tasdiq saqlanib qoladi.

Xizmat narxi, erkin summali hisob va xizmatni bekor belgilash xo‘jayin huquqi bilan cheklangan. Xo‘jayin bemorlar, xodimlar, klinika va tarif ma’lumotlarini tahrirlaydi. Moliyaviy yozuvlar to‘g‘ridan to‘g‘ri o‘chirilmaydi/tahrirlanmaydi: xizmat sabab bilan bekor qilinadi, pul qaytishi alohida operatsiya. Xodim o‘chirish o‘rniga faolsizlantiriladi. Shu bilan tarix saqlanadi.

Harakatlar tarixi kim/qachon/nima qilganini, tasdiqlovchi va bajaruvchini ko‘rsatadi. Yangi bemor, xodim, tarif va klinika ma’lumoti tahrirlarida oldingi/yangi qiymatlar ko‘rinadi. Oldingi tarixdan oldingi qiymatni to‘qib chiqarish qilinmadi: u davrda saqlanmagan tafsilotlar bo‘sh qoladi. Eski yozuvlarni sahifalab ochish va to‘liq CSV olish mumkin.

Audit, to‘lov, xizmat haqi, xarajat, ombor harakati, kvitansiya va klinik nusxalarni dastur orqali o‘chirish yoki ustidan yozish bloklangan. Bu bazadagi 18 ta himoya triggeri bilan ham tekshirildi. Xo‘jayin nazorati Kassa va to‘lovlar hamda Harakatlar tarixi sahifalarida bor.

Tekshiruv: **84 ta avtomatik test o‘tdi**. 14 hisob bilan kirish, 14 xil parol, 13 ta birinchi kirish cheklovi, barcha eski umumiy parollar rad etilishi tekshirildi. Brauzerda 5 000 so‘m qaytarim va 1 000 so‘m xarajat so‘rovi → xo‘jayin tasdig‘i → kassir bajarishi → smena yopilishi bajarildi. Boshlang‘ich 50 000, yakuniy 44 000, farq 0; bular DEMO operatsiyalar. DH-00008 bemorning oldingi 610 000/610 000 hisobi o‘zgarmadi.

Bu o‘g‘rilikni 100% imkonsiz qiladi degani emas: dasturga kiritilmagan naqd pulni dastur o‘zi aniqlamaydi. Server/baza fayllariga xodimlarning to‘g‘ridan to‘g‘ri kirishini cheklash, egada yagona boshqaruv hisobi bo‘lishi, amaldagi naqd pulni solishtirish va tashqi avtomatik zaxira haqiqiy klinikada zarur. Hozir bu lokal pilot; tashqi audit ombori va avtomatik tashqi zaxira ulanmagan.

**0.4.0 — rahbar va shifokor CRM panellari**

- Bemor va bajarilgan tashrifni bir oynada yozish, bir nechta xizmat va miqdor, qisman to‘lov, keyingi tashrif sanasi. Kelajak qabulini avvalgidek Qabul va navbat bo‘limida yozing.
- Shifokor o‘z xizmatlarini kiritadi, rahbar uning tarifini belgilaydi. Narx va xizmat nomi tashrifda saqlanadi, eski hisob tarif bilan o‘zgarmaydi. Oldindan hisoblangan qabul ikkinchi marta hisoblanmaydi.
- Qayta kelish ro‘yxati, muddatidan o‘tganlar, sana almashtirish, sabab bilan eslatmani yopish. Qayta tashrif yozilganda muddati kelgan eski eslatma yopiladi. Bu SMS orqali avtomatik bemor chaqirish emas.
- Rahbar barcha shifokorlar ko‘rsatkichini, shifokor faqat o‘ziga biriktirilgan xizmat va tushumni ko‘radi. Klinikaga tushgan har bir so‘m shifokor maoshi deb hisoblanmaydi. Ko‘p shifokorli bemor to‘lovida mas’ul shifokorni tanlash mumkin; noaniq tushum alohida qoladi.
- Hisobotda xizmat haqi/to‘lov yozilgan kun, ko‘riklar sonida amalda bajarilgan sana ishlatiladi. Eski klinik yakunlangan qabullar ham soniga kiradi. Yangi Tashriflar sahifasi birlashtirilgan CRM shakli orqali yozilgan tashriflarni ko‘rsatadi; oldingi tarix Bemor kartasi va Shifokor kabinetida qoladi.
- Bemorlar, tashriflar, qayta kelishlar va moliyaviy hisobotni haqiqiy XLSX fayliga chiqarish. XLSX yaratish va huquqlar API testida tekshirildi; in-app brauzer yuklashni bekor qilgani uchun odatiy Chrome’da fayl saqlashni qabul sinovida tekshiring.
- Telegram: `.env.example` → `.env`. `CLINIC_TELEGRAM_TOKEN`, `CLINIC_TELEGRAM_BOT_USERNAME`, `CLINIC_PUBLIC_URL` sozlanadi. Tokenni chatga yoki manba arxiviga qo‘ymang. Himoyalangan ommaviy HTTPS manzil Telegramdan brauzerga kirish uchun kerak. Mahalliy localhost havolasi boshqa qurilmada ishlamaydi.
- Mening hisobim → Telegram hisobini ulash → botga bir martalik `/start KOD`; keyin `/login`. Bog‘lash kodi 15 daqiqa, kirish havolasi 5 daqiqa va bir martalik. Dastlabki parol talabi Telegram bilan chetlab o‘tilmaydi. Hisob uzilsa Telegramdan ochilgan sessiyalar ham yopiladi.
- Xo‘jayinga yangi to‘lov, qaytarim, xarajat, narx o‘zgarishi va boshqa muhim hodisalar haqida umumiy Telegram xabari. Bemor tashxisi va kartasi Telegramga yuborilmaydi; tafsilotlar tizimda. Hozir haqiqiy bot ulanmagan.

Asosiy batafsil yangilanish: `DiHome-CRM-yangilanish.md`; botni sozlash: `Telegram-qollanma.md`.

Docker fayliga Excel paketlarini o‘rnatish qo‘shilgan, ammo joriy yangilanishning Docker build/run sinovi bajarilmagan. Asosiy tekshirilgan ishga tushirish — Node.js orqali Windows localhost.

To‘lov formasining ortiqcha pastki bo‘sh joyi tuzatildi; rahbar/managerga to‘langan summa maydoni, registrator/shifokorga kassir izohi, jami/to‘lov/qarz/avans ko‘rsatkichlari qo‘shildi. Chrome’da 375 px qayta tekshiruvdan o‘tdi.
