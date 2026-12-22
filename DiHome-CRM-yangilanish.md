**0.6.0 dagi amaldagi tartib:** registrator va kassir yagona vazifada. Bemor, xizmat, to‘liq to‘lov va chek bir oynada. Tafsilot: `DiHome-kassir-registrator.md`. Quyidagi 0.4.0 bo‘limi avvalgi imkoniyatlar tarixidir; reception to‘lov cheklovi 0.6.0 da bekor qilingan.

**DiHome CRM 0.4.0 — rahbar va shifokor panellari**

Ishlayotgan manzil: http://localhost:5081. Loyiha: `D:\ShifoClinic`. Xo‘jayin logini `owner`; mavjud parol o‘zgartirilmadi. Shaxsiy rekvizitlar alohida maxfiy faylda, arxivga kiritilmagan.

**Qo‘shilgan ish jarayoni**

1. Bosh sahifa yoki Bemorlar → Bemor va tashrif yozish. Yangi bemor yoki mavjud kartani tanlang, shifokor, bajarilgan sana, xizmatlar va miqdorni kiriting. Kelajak uchun qabul alohida Qabul va navbat orqali yoziladi.
2. Rahbar/manager shu oynada qisman yoki to‘liq to‘lov yozishi mumkin. Shifokor va reception bu oynada pul qabul qilmaydi; kassir Kassa va to‘lovlar orqali, ochiq smenada qabul qiladi.
3. Xizmatlar yig‘indisi va shu tashrifning to‘lanmagan summasi oldindan ko‘rinadi. Umumiy avans/qarz bemor kartasida yuritiladi. Laboratoriya/UZI xizmati tanlansa tegishli yo‘llanma ham avtomatik ochiladi.
4. Keyingi tashrif sanasini yoki 7/14/15/30 kun tugmasini tanlang. Muddati o‘tganlar Qayta kelishlar va bosh sahifada chiqadi. Tashrif yozish o‘sha shifokorni tanlaydi. Qaytib kelganida eski muddati kelgan eslatma bajarilgan bo‘ladi.
5. Rahbar Shifokor tariflari orqali xizmat va narxni belgilaydi; shifokor o‘z tariflarini ko‘radi. Eski tashrif narxi va avval hisoblangan qabul saqlanadi. Bir qabulga qayta haq yozilmaydi.
6. Hisobotlar → davr va shifokor. Xizmat haqi, qabul qilingan pul, qaytarim, usullar va yakunlangan ko‘riklar alohida. Shifokor faqat o‘z ko‘rsatkichlarini ko‘radi. Bu maosh yoki buxgalteriya foydasi emas.
7. Bemorlar, tashriflar, qayta kelishlar va hisobotlarni Excelga chiqaring. Kassada ko‘p shifokorga borgan bemor to‘lovining mas’ul shifokorini tanlash mumkin; aniqlanmagan tushum alohida ko‘rsatiladi.
8. Xabarnomalar rahbarga muhim hodisalarni ko‘rsatadi. Ulanishlar va Mening hisobim orqali Telegram sozlanadi. Token hali kiritilmagan.

Yangi Tashriflar ro‘yxati birlashtirilgan shaklda yozilgan tashriflarni ko‘rsatadi. Oldingi yakunlangan ko‘riklar hisobot soniga kiradi va avvalgi bemor kartalarida saqlanadi. Moliyaviy davr xizmat/to‘lov yozilgan vaqt bo‘yicha; ko‘rik soni amalda bajarilgan sana bo‘yicha.

**Saqlangan modullar va nazorat**

Palata/yotoq, bron/yotqizish/chiqarish, oshxona, ingredientlar va tannarx, ombor, laboratoriya/UZI natijalari, klinik yozuvlar va nusxalari, tayinlovlar, smena va xarajatlar saqlandi. Besh til ishlaydi: English, Русский, o‘zbek lotin, kirill va Ş/Ç/Ō/Ğ varianti.

Kassirning qaytarim/xarajatiga xo‘jayin tasdig‘i, bir martalik bajarish, sabab va harakatlar tarixi saqlanadi. Moliyaviy yozuv o‘chirilmaydi, sabab bilan bekor qilinadi; qaytarim alohida yoziladi. Bu nazorat xodimning har qanday firibgarligini mutlaqo imkonsiz qilmaydi: bank/terminal bilan solishtirish va klinika ichki nazorati ham kerak.

58/80 mm va A4 ichki kvitansiya bor. U fiskal chek emas; real printer va fiskal integratsiya hali sinalmagan.

**Amaliy tekshiruv**

- 114 avtomatik test: avvalgi modullar, atomar ko‘p xizmatli tashrif, xatoda to‘liq qaytish, narx saqlanishi, huquqlar, shifokor hisoboti, haqiqiy XLSX o‘qib tekshirish, Telegram kodi/havolasi va sessiya nazorati.
- Asosiy demoda DH-00009: Mukaddas Arzikulov, konsultatsiya 250 000 + qon tahlili 60 000 = 310 000 so‘m; to‘lov 100 000, qarz 210 000. DH-V-000001, kvitansiya DH-2026-000008. 15-dekabr qayta kelish 22-dekabrda 7 kun kechikkan deb ko‘rindi.
- Alohida vaqtinchalik bazada shifokor brauzeri: 180 000 + 2×70 000 = 320 000 so‘mlik qayta tashrif yozildi, eski eslatma yopildi, yangi sana 5-yanvar 2027. Shifokorda pul kiritish maydoni yo‘q, hisobot o‘ziga tegishli. Bu sinov asosiy bazani o‘zgartirmadi.
- Eski DH-00008: 610 000 xizmat, 610 000 to‘lov, qarz 0 saqlandi. Kardiolog oy hisoboti: 920 000 xizmat, 710 000 tushum, 2 yakunlangan ko‘rik.
- Besh til brauzerda qayta tekshirildi; rahbar/shifokor konsolida xato topilmadi. Ekranlar `evidence/dihome-crm/` ichida.
- Hozirgi mobil qayta sinovda in-app brauzer o‘lchamni qo‘llamadi. Oldingi versiyada 375 px tekshirilgan; yangi shakllarning haqiqiy telefondagi qabul sinovi hali kerak.
- In-app brauzer Excel yuklashni bekor qildi. Server yaratgan fayl testlarda ExcelJS bilan qayta ochilib tekshirildi; Chrome’da odatiy saqlashni klinika sinovida tekshirish kerak.

**ClinicCRM bilan hozirgi farq**

Oldingi taqqoslashda yetishmagan birlashtirilgan tashrif, ko‘p xizmat, shifokor tarifi, qayta kelishlar, shifokor tushumi va XLSX qo‘shildi. Telegram dasturiy qismi tayyor, haqiqiy botga hali ulanmagan. Bular kundalik CRM bo‘shliqlarini qisqartiradi; sotuvchining barcha ichki funksiyalari bilan to‘liq tengligi isbotlangan emas.

Hali real server/HTTPS, tashqi avtomatik zaxira va tiklash mashqi, klinika xodimlari bilan qabul sinovi, real yuklama, fiskal kassa, Click/Payme avtomatik tasdiqi, SMS/bemor xabarlari, analizator/PACS, fayl biriktirish, partiya/yaroqlilik, shifokor maoshi/ulushi, sug‘urta, filiallar va to‘liq buxgalteriya yo‘q yoki ulanmagan. Hozirgi mahsulot — ishlaydigan mahalliy pilot.

**Ishga tushirish va topshirish**

Joriy kompyuterda `DiHome-ishga-tushirish.cmd` yoki `D:\ShifoClinic\Start-Clinic.cmd`. Node.js 24+ kerak. Yangi manba nusxasida birinchi marta `npm ci --omit=dev`; Windows launcher paket yo‘q bo‘lsa shu o‘rnatishni bajaradi. Keyin `npm start`. Mahalliy ish internet talab qilmaydi; Telegram internet talab qiladi.

`DiHome-manba-kodi.zip` manba, package-lock, test va qo‘llanmalarni oladi. Bemor bazasi, zaxira, sessiya, `.env`, shaxsiy parollar va node_modules kiritilmagan. Yangi bo‘sh bazada namunaviy hisoblar ochiladi — uni joriy klinika bazasining o‘rniga qo‘ymang.

Yakuniy zaxira yaxlitligi tekshirildi: `D:\ShifoClinic\backups\clinic-2026-12-22T10-54-31-290Z.sqlite`. Zaxira ham bazadagi shaxsiy ma’lumot va sessiyalarni oladi; uni maxfiy saqlang. Manba arxiviga kiritilmagan. Mahalliy server yaratgan kardiolog XLSX hisoboti ham qayta ochildi: 3 ish varag‘i, format to‘g‘ri. Docker build/run joriy bosqichda sinalmagan.


**To‘lov oynasi tuzatishi — 22-dekabr 2026**

Bemor va tashrif formasida registrator va shifokorga to‘lovni kassir qabul qilishi haqida izoh chiqadi. Rahbar/managerda To‘langan summa, so‘m maydoni bor. Barcha rollarda shu tashrifning jami, to‘lovi va qolgan qarzi ko‘rinadi; ortiqcha to‘lov alohida avans sifatida ko‘rsatiladi. Forma hali saqlanmagan bo‘lsa bu hisoblar dastlabki ko‘rsatkich; haqiqiy yozuv saqlashda yaratiladi. Bu bemorning barcha eski to‘lovlari yig‘indisi emas.

Xizmatlar ro‘yxatidagi ortiqcha yashirin miqdor yorliqlari olib tashlandi va ro‘yxat joylashuvi cheklab qo‘yildi. Shu yorliqlar modalning pastida katta bo‘sh joy hosil qilgan. Forma tanasi ichida aylantiriladi, sarlavha va Saqlash/Bekor qilish pastda doim ko‘rinadi.

Chrome’da rahbar va registrator hisoblari tekshirildi: 250 000 xizmat − 100 000 to‘lov = 150 000 qarz; 300 000 to‘lovda qarz 0 va avans 50 000. 375 px mobil kenglikda yon tomonga chiqish yo‘q, oynadan keyingi bo‘sh joy yo‘q. Sinovda yangi bemor yoki haqiqiy to‘lov yuborilmadi. Jami 117 avtomatik test o‘tdi. Dalillar: `evidence/visit-payment-fix/`.
