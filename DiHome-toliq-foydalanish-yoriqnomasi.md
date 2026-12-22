**DiHome 0.6.1 — tizimdan foydalanish bo‘yicha to‘liq yo‘riqnoma**

Manzil: http://localhost:5081. Loyiha: D:\ShifoClinic. Node.js 24+; Start-Clinic.cmd orqali ochiladi.

Har bir xodim o‘z login-paroli bilan kiradi. Registrator va kassir endi bitta “Kassir / registrator” vazifasida. Eski reception va cashier loginlari hamda parollari saqlanadi; bitta umumiy parol ishlatish talab qilinmaydi.

**Bemor yo‘li**

Kassir / registrator smenani ochadi → bemor va shifokorni tanlaydi → xizmatlarni belgilaydi → to‘liq to‘lovni tekshiradi → Saqlash va chekni ochishni bosadi → 58/80 mm yoki A4 / PDF chiqaradi → shifokor o‘z navbatidan bemorni ochib ko‘rikni yakunlaydi.

Kassir yangi tashrifni qisman to‘lov bilan saqlay olmaydi. Oldingi avans hisobga olinadi. Kelajak qabuli oldindan yozilishi mumkin, yangi kassada yozilgan qabulni boshlashdan oldin bemor hisobi to‘lanadi. Eski to‘lanmagan summalar o‘chirilmaydi; “To‘lov kutilmoqda” deb ko‘rinadi. Administrator va manager eski hisoblarni tuzatish hamda nazorat ishlarini o‘z huquqlari doirasida bajaradi.

Chek: DiHome, manzil va telefon, chek raqami, bemor/karta, kassir, shifokor, qabul sanasi-soati, to‘lov vaqti/usuli, xizmatlar, miqdor, birlik narxi va jami. Ichki kvitansiya; fiskal kassa integratsiyasi alohida. Jismoniy printerda tekshirish klinikadagi uskunada bajariladi.

**Rollar va yo‘riqnoma mavzulari**

| Rol | Mavzular |
|---|---|
| Administrator | Tizimdan foydalanishni boshlash; Shaxsiy hisob va Telegram; Yordamchi qanday ishlaydi?; Bemor va bajarilgan tashrifni yozish; Bemor kontaktlarini tahrirlash; Kelajak qabuliga yozish va navbat; Qayta kelishlar nazorati; Kassa smenasini ochish va yopish; Bemor to‘lovini qabul qilish; Kvitansiya va chek chiqarish; Tushum va qarzdorlik hisobotlari; Ko‘rik va tibbiy yozuv; Laboratoriya va UZI yo‘llanmasi; Dori tayinlovini qayd etish; Bemor ko‘rsatkichlarini yozish; Laboratoriya ish ro‘yxati va namuna; Laboratoriya natijasini saqlash va tuzatish; UZI va diagnostika ish ro‘yxati; Palata: bron, yotqizish va chiqarish; Ombor kirimi va sarfi; Oshxona: parhez, taom va tannarx; Shifokor tariflarini belgilash; Xodimlar va shaxsiy hisoblar; Qaytarim va xarajatlarni tasdiqlash; Zaxira nusxasi va tiklash; Harakatlar tarixi va nazorat; AI va Telegram ulanishlari; Kassir / registrator: bemordan chekkacha |
| Rahbar | Tizimdan foydalanishni boshlash; Shaxsiy hisob va Telegram; Yordamchi qanday ishlaydi?; Bemor va bajarilgan tashrifni yozish; Bemor kontaktlarini tahrirlash; Kelajak qabuliga yozish va navbat; Qayta kelishlar nazorati; Kassa smenasini ochish va yopish; Bemor to‘lovini qabul qilish; Kvitansiya va chek chiqarish; Pul qaytarishga so‘rov berish; Xarajatga tasdiqlash so‘rovi; Tushum va qarzdorlik hisobotlari; Laboratoriya va UZI yo‘llanmasi; Palata: bron, yotqizish va chiqarish; Ombor kirimi va sarfi; Oshxona: parhez, taom va tannarx; Harakatlar tarixi va nazorat; Kassir / registrator: bemordan chekkacha |
| Kassir / registrator | Tizimdan foydalanishni boshlash; Shaxsiy hisob va Telegram; Yordamchi qanday ishlaydi?; Bemor va bajarilgan tashrifni yozish; Bemor kontaktlarini tahrirlash; Kelajak qabuliga yozish va navbat; Qayta kelishlar nazorati; Kassa smenasini ochish va yopish; Bemor to‘lovini qabul qilish; Kvitansiya va chek chiqarish; Pul qaytarishga so‘rov berish; Xarajatga tasdiqlash so‘rovi; Tushum va qarzdorlik hisobotlari; Laboratoriya va UZI yo‘llanmasi; Palata: bron, yotqizish va chiqarish; Kassir / registrator: bemordan chekkacha |
| Shifokor | Tizimdan foydalanishni boshlash; Shaxsiy hisob va Telegram; Yordamchi qanday ishlaydi?; Bemor va bajarilgan tashrifni yozish; To‘lov maydoni nega yo‘q?; Qayta kelishlar nazorati; Ko‘rik va tibbiy yozuv; O‘z xizmatlari va tariflarini ko‘rish; Shifokorning o‘z hisoboti; Laboratoriya va UZI yo‘llanmasi; Dori tayinlovini qayd etish; Bemor ko‘rsatkichlarini yozish |
| Hamshira | Tizimdan foydalanishni boshlash; Shaxsiy hisob va Telegram; Yordamchi qanday ishlaydi?; Laboratoriya va UZI yo‘llanmasi; Bemor ko‘rsatkichlarini yozish; Palata: bron, yotqizish va chiqarish; Ombor kirimi va sarfi |
| Oshxona xodimi | Tizimdan foydalanishni boshlash; Shaxsiy hisob va Telegram; Yordamchi qanday ishlaydi?; Ombor kirimi va sarfi; Oshxona: parhez, taom va tannarx |
| Laboratoriya xodimi | Tizimdan foydalanishni boshlash; Shaxsiy hisob va Telegram; Yordamchi qanday ishlaydi?; Laboratoriya ish ro‘yxati va namuna; Laboratoriya natijasini saqlash va tuzatish |
| Diagnostika mutaxassisi | Tizimdan foydalanishni boshlash; Shaxsiy hisob va Telegram; Yordamchi qanday ishlaydi?; UZI va diagnostika ish ro‘yxati |

**AI yordamchi**

Pastki o‘ngdagi AI → Savol-javob yoki Qo‘llanma. Savolni o‘z vazifangiz bo‘yicha bering; yordamchi foydalanuvchi roliga mos tasdiqlangan yo‘riqnomalarni ko‘rsatadi. Bemorga oid maxfiy ma’lumot yoki API kalitini chatga kiritmang.

**1. Tizimdan foydalanishni boshlash**

Rollar: Administrator, Rahbar, Kassir / registrator, Shifokor, Hamshira, Oshxona xodimi, Laboratoriya xodimi, Diagnostika mutaxassisi. Bo‘lim: Bosh sahifa.

1. Shaxsiy login va parolingiz bilan kiring. Birinchi kirishda vaqtinchalik parolni almashtiring.
2. Chap menyuda faqat vazifangizga ruxsat etilgan bo‘limlar chiqadi. Bemorni yuqoridagi qidiruvdan toping.
3. Pastki o‘ngdagi yordamchidan amalni so‘rang yoki Qo‘llanma bo‘limini oching. Ish tugagach Chiqish tugmasini bosing.

**2. Shaxsiy hisob va Telegram**

Rollar: Administrator, Rahbar, Kassir / registrator, Shifokor, Hamshira, Oshxona xodimi, Laboratoriya xodimi, Diagnostika mutaxassisi. Bo‘lim: Mening hisobim.

1. Mening hisobim sahifasida o‘z parolingizni almashtirishingiz mumkin. Parolingizni boshqa xodimga bermang.
2. Telegram bot sozlangan bo‘lsa Telegram hisobini ulash tugmasidan bir martalik kod oling va botga yuboring.
3. Bot ulanmagan bo‘lsa administrator sozlaydi. Telefon yo‘qolsa Telegramni uzing; undan ochilgan sessiyalar yopiladi.

**3. Yordamchi qanday ishlaydi?**

Rollar: Administrator, Rahbar, Kassir / registrator, Shifokor, Hamshira, Oshxona xodimi, Laboratoriya xodimi, Diagnostika mutaxassisi. Bo‘lim: Mening hisobim.

1. Yordamchi faqat dasturdagi amallarni va sizning vazifangizga tegishli qo‘llanmani tushuntiradi.
2. Bemor ismi, telefon, tashxis, parol yoki API kalitini chatga yozmang. Yordamchi bemor bazasidan ma’lumot olmaydi va amallarni bajarmaydi.
3. AI ulanmasa yoki kvota tugasa mahalliy qo‘llanma javob beradi. Javobdagi bo‘lim havolasi orqali o‘zingiz amalni bajarasiz.

**4. Bemor va bajarilgan tashrifni yozish**

Rollar: Administrator, Rahbar, Kassir / registrator, Shifokor. Bo‘lim: Bemorlar.

1. Bemorlar → Bemor va tashrif yozish tugmasini bosing. Avval qidirib, takroriy karta ochilmasligini tekshiring.
2. Yangi bemor yoki Mavjud bemorni tanlang. Kontaktlar, shifokor, bajarilgan sana, xizmatlar va miqdorni belgilang.
3. Jami va to‘lovni tekshiring. Kassir / registrator to‘liq summani qabul qiladi, Saqlash va chekni ochishni bosadi. Shifokor o‘z qabulini yakunlaydi. Kelajak qabulini Qabul va navbatda belgilang.

**5. Bemor kontaktlarini tahrirlash**

Rollar: Administrator, Rahbar, Kassir / registrator. Bo‘lim: Bemorlar.

1. Bemorlar ro‘yxatidan kerakli kartani oching va Tahrirlashni bosing.
2. Ism, telefon va boshqa kontaktlarni tekshirib saqlang. O‘zgarish oldingi/yangi qiymat bilan jurnalda qoladi.
3. Moliyaviy tarixni kontakt tahriri orqali o‘zgartirib bo‘lmaydi. Bir bemorga ikki karta ochilgan bo‘lsa rahbarga bildiring.

**6. Kelajak qabuliga yozish va navbat**

Rollar: Administrator, Rahbar, Kassir / registrator. Bo‘lim: Qabul va navbat.

1. Qabul va navbat → Yangi qabul. Bemor, shifokor, xizmat, sana va vaqtni tanlang.
2. Shifokor jadvali va vaqt to‘qnashuvi tekshiriladi. Xizmat tanlansa tegishli xizmat haqi hisoblanadi.
3. Kutayotgan qabulni ko‘chirish yoki sabab bilan bekor qilish mumkin. Zarur bo‘lsa qabul talonini chiqaring; xizmatni qayta hisoblamang.

**7. To‘lov maydoni nega yo‘q?**

Rollar: Shifokor. Bo‘lim: Bemorlar.

1. Shifokor hisobida to‘lov kiritish huquqi yo‘q. Bemor va tashrifni xizmatlar bilan saqlang.
2. To‘lovni kassir Kassa va to‘lovlar bo‘limida bemorni topib qabul qiladi va kvitansiya chiqaradi.
3. Shu oynadagi to‘lov 0 bo‘lishi hali pul qayd etilmaganini bildiradi. Rahbar/manager oynasida to‘langan summa maydoni bor; sizga qo‘shimcha huquq kerak bo‘lsa rahbar belgilaydi.

**8. Qayta kelishlar nazorati**

Rollar: Administrator, Rahbar, Kassir / registrator, Shifokor. Bo‘lim: Qayta kelishlar.

1. Tashrif yozishda Keyingi tashrif sanasini yoki 7/14/15/30 kun tugmasini tanlang.
2. Qayta kelishlar sahifasida muddati o‘tganlar ko‘rinadi. Tashrif yozish bemor va mas’ul shifokorni tanlaydi.
3. Qayta tashrifda muddati kelgan eski eslatma yopiladi. Sana almashtirish yoki sabab bilan yopish mumkin. Hozir bemorga avtomatik SMS yuborilmaydi.

**9. Kassa smenasini ochish va yopish**

Rollar: Administrator, Rahbar, Kassir / registrator. Bo‘lim: Kassa va to‘lovlar.

1. Kassa va to‘lovlar → Smenani ochish. Kassadagi boshlang‘ich naqd pulni kiriting; kassir to‘lovdan oldin smena ochadi.
2. Naqd tushum, qaytarim va xarajatlar smenaning hisoblangan qoldig‘iga ta’sir qiladi. Karta va o‘tkazmani naqd deb yozmang.
3. Smenani yopishda haqiqiy naqdni sanab kiriting. Farq bo‘lsa sabab yozing; tarixda hisoblangan va sanalgan qoldiq saqlanadi.

**10. Bemor to‘lovini qabul qilish**

Rollar: Administrator, Rahbar, Kassir / registrator. Bo‘lim: Kassa va to‘lovlar.

1. Kassir / registrator avval smena ochadi. Yangi bemor uchun Bemor va tashrif yozish oynasini oching; mavjud hisobni yopish uchun Kassa va to‘lovlardan bemorni tanlang.
2. To‘lov/depozit turini, summa va haqiqiy usulni — naqd, karta yoki bank o‘tkazmasini — kiriting. Bir nechta shifokor bo‘lsa mas’ulini tanlang.
3. Kassirda to‘liq summa avtomatik hisoblanadi; avans hisobga olinadi. Qisman to‘lov rad etiladi. Saqlash va chekni ochishni bir marta bosing. To‘lovni tahrirlab yoki o‘chirib bo‘lmaydi.

**11. Kvitansiya va chek chiqarish**

Rollar: Administrator, Rahbar, Kassir / registrator. Bo‘lim: Kassa va to‘lovlar.

1. Kassa va to‘lovlar tarixidagi to‘lov yonidan Chop etish tugmasini bosing.
2. 58 mm, 80 mm yoki A4 formatini tanlang. Brauzerning Print oynasida printer yoki PDF saqlashni tanlang.
3. Bu ichki kvitansiya; fiskal kassa integratsiyasi ulanmagan. Printer bo‘lmasa PDF orqali ko‘rinishini tekshiring.

**12. Pul qaytarishga so‘rov berish**

Rollar: Rahbar, Kassir / registrator. Bo‘lim: Kassa va to‘lovlar.

1. Bemorning sarflanmagan avansi borligini tekshiring. Kassa → Pul qaytarish so‘rovi orqali summa, usul va sababni kiriting.
2. Xo‘jayin tasdiqlashini kuting. O‘zingiz bergan so‘rovni o‘zingiz tasdiqlay olmaysiz.
3. Tasdiqlangan so‘rovda Bajarish tugmasini bosing. U bir marta bajariladi; naqd qaytarim smenadagi puldan oshmaydi.

**13. Xarajatga tasdiqlash so‘rovi**

Rollar: Rahbar, Kassir / registrator. Bo‘lim: Xarajatlar.

1. Xarajatlar → Xarajat so‘rovi. Nomi, tur, summa, sana, to‘lov usuli va sababni yozing.
2. Xo‘jayin tasdiqlagach so‘rovni bajaring. Rad etilgan so‘rovni ijro qilib bo‘lmaydi.
3. Naqd xarajat uchun ochiq smena va yetarli qoldiq kerak. Ombor xaridi avtomatik xarajatga kirgan bo‘lsa uni yana yozmang.

**14. Tushum va qarzdorlik hisobotlari**

Rollar: Administrator, Rahbar, Kassir / registrator. Bo‘lim: Hisobotlar.

1. Hisobotlar sahifasida boshlanish/tugash sanasi va kerak bo‘lsa shifokorni tanlang, Ko‘rsatishni bosing.
2. Xizmat haqi, tushum va qaytarim alohida. Bu shifokor maoshi yoki buxgalteriya foydasi emas; biriktirilmagan tushum alohida ko‘rsatiladi.
3. Excel yuklash orqali tanlangan hisobotni oling. Bemor qarzi va avansini Bemorlar yoki Kassa sahifasidan tekshiring.

**15. Ko‘rik va tibbiy yozuv**

Rollar: Administrator, Shifokor. Bo‘lim: Shifokor kabineti.

1. Shifokor kabinetida o‘z qabulingiz yonidagi Ko‘rik tugmasini bosing va bemor kartasini tekshiring.
2. Shikoyat, anamnez, tashxis, davolash rejasi va parhezni o‘zingizning klinik xulosangiz asosida kiriting.
3. Saqlang. Tahrirda oldingi nusxalar qoladi. Yordamchi tashxis yoki davolash tavsiyasi bermaydi.

**16. O‘z xizmatlari va tariflarini ko‘rish**

Rollar: Shifokor. Bo‘lim: Shifokor tariflari.

1. Shifokor tariflari sahifasida o‘zingizga biriktirilgan xizmat va narxlarni ko‘ring.
2. Tarifni rahbar belgilaydi. Xato narx bo‘lsa rahbarga xabar bering; shifokor uni o‘zgartira olmaydi.
3. Bemor va tashrif yozishda bir nechta xizmat tanlash mumkin. Saqlangan tashrif narxi keyingi tarif o‘zgarishi bilan almashmaydi.

**17. Shifokorning o‘z hisoboti**

Rollar: Shifokor. Bo‘lim: Hisobotlar.

1. Hisobotlar sahifasida davrni tanlang va Ko‘rsatishni bosing.
2. Faqat sizga biriktirilgan xizmat, to‘lov va ko‘riklar ko‘rsatiladi. Boshqa shifokor yoki klinika umumiy tushumi ochilmaydi.
3. Excel yuklash mumkin. Bu ko‘rsatkichlar ish haqi emas; maosh/ulush hisoblash hozir ulanmagan.

**18. Laboratoriya va UZI yo‘llanmasi**

Rollar: Administrator, Rahbar, Kassir / registrator, Shifokor, Hamshira. Bo‘lim: Laboratoriya.

1. Laboratoriya yoki UZI va diagnostika → Yangi buyurtma. Bemor, xizmat va mavjud bo‘lsa mas’ul mutaxassisni tanlang.
2. Saqlang. Xizmat haqi avtomatik hisobga kiradi; ayni xizmatni qo‘lda ikkinchi marta qo‘shmang.
3. Natijani tegishli laborant/UZI mutaxassisi kiritadi. Registrator klinik xulosa matnini ko‘rmaydi; shifokor tegishli bemor kartasidan ko‘radi.

**19. Dori tayinlovini qayd etish**

Rollar: Administrator, Shifokor. Bo‘lim: Shifokor kabineti.

1. O‘z ko‘rigingiz yoki bemor kartasidan Dori tayinlash tugmasini oching.
2. Shifokor belgilagan dori, doza, qabul tezligi, davomiylik va ko‘rsatmani kiriting.
3. Saqlab A4/PDF blankni oching. Yordamchi dori yoki doza tanlamaydi; apteka sotuvi ulanmagan.

**20. Bemor ko‘rsatkichlarini yozish**

Rollar: Administrator, Shifokor, Hamshira. Bo‘lim: Bemorlar.

1. Tegishli bemor kartasidan Ko‘rsatkichlarni yozish tugmasini oching.
2. O‘lchangan bosim, puls, harorat, SpO2 va vaznni tegishli birlikda kiriting.
3. Tekshirib saqlang. Dastur yozuvni saqlaydi; natijaning tibbiy talqinini mas’ul shifokor qiladi.

**21. Laboratoriya ish ro‘yxati va namuna**

Rollar: Administrator, Laboratoriya xodimi. Bo‘lim: Laboratoriya.

1. Laboratoriyada sizga biriktirilgan yoki hali biriktirilmagan tahlil buyurtmalarini ko‘ring.
2. Buyurtmani ochib bemor kartasi va xizmatni tekshiring; namuna olinganda Namuna olindi holatini belgilang.
3. Natijani Saqlash orqali ko‘rsatkichlar va xulosani kiriting. Qurilma integratsiyasi yo‘q, natija qo‘lda yoziladi.

**22. Laboratoriya natijasini saqlash va tuzatish**

Rollar: Administrator, Laboratoriya xodimi. Bo‘lim: Laboratoriya.

1. Buyurtmada Natijani saqlashni oching. Ko‘rsatkich nomi, qiymat, birlik, referens va xulosani tekshiring.
2. Natijani tuzatishda sabab yozing; avvalgi nusxa tarixda qoladi.
3. Natijani A4/PDF yoki printer orqali chiqaring. Boshqa mutaxassisga biriktirilgan buyurtmaga kirish cheklangan.

**23. UZI va diagnostika ish ro‘yxati**

Rollar: Administrator, Diagnostika mutaxassisi. Bo‘lim: UZI va diagnostika.

1. UZI va diagnostikada o‘zingizga biriktirilgan yoki biriktirilmagan buyurtmani oching.
2. Bemor va tekshiruvni tekshirib, natija ko‘rsatkichlari va xulosani kiriting, so‘ng saqlang.
3. Tuzatishda sabab va eski nusxa qoladi. A4/PDF chiqarish bor; UZI suratini biriktirish va PACS ulanmagan.

**24. Palata: bron, yotqizish va chiqarish**

Rollar: Administrator, Rahbar, Kassir / registrator, Hamshira. Bo‘lim: Palata va yotoqlar.

1. Palata va yotoqlar → Bron yoki Yotqizish. Bemor, bo‘sh yotoq, sana va parhezni tanlang; ustma-ust bron bloklanadi.
2. Palata almashtirilsa Ko‘chirishni ishlating. Kunlik narx yotqizish paytida saqlanadi; dastlabki hisob kartada ko‘rinadi.
3. Chiqarishda kamida bir kun hisoblanadi; qarz bo‘lsa oddiy xodim chiqara olmaydi. Rahbar/manager qarzga chiqarishni alohida belgilaydi.

**25. Ombor kirimi va sarfi**

Rollar: Administrator, Rahbar, Hamshira, Oshxona xodimi. Bo‘lim: Ombor.

1. Omborda qoldiq va minimal miqdorni tekshiring. Oshxona faqat oziq-ovqatni ko‘radi; hamshira ruxsat etilgan material sarfini yozadi.
2. Kirim huquqi bo‘lgan xodim mahsulot, miqdor va narxni kiritadi. Sarfda mahsulot va haqiqiy miqdorni tanlang; yetishmasa operatsiya rad etiladi.
3. Bemor uchun material sarflansa tegishli kartani tanlang. Dorilar partiyasi va yaroqlilik muddati hozir yuritilmaydi.

**26. Oshxona: parhez, taom va tannarx**

Rollar: Administrator, Rahbar, Oshxona xodimi. Bo‘lim: Oshxona.

1. Oshxonada faol statsionar bemorlar bo‘yicha shaxssiz parhez sonlarini ko‘ring; bemorlarning tibbiy kartalari ochilmaydi.
2. Retseptga bir porsiya ingredient miqdorini belgilang. Tayyorlashda retsept va porsiya sonini tanlang.
3. Yetarli mahsulot bo‘lsa sarf va umumiy/bir porsiya tannarxi hisoblanadi. Yetishmasa hech bir ingredient sarflanmaydi; kirim xarajatini yana yozmang.

**27. Shifokor tariflarini belgilash**

Rollar: Administrator. Bo‘lim: Shifokor tariflari.

1. Shifokor tariflari → shifokorni tanlang. Xizmatlarni yoqing va shu shifokor narxini kiriting.
2. Tariflarni saqlang. Yangi qabul va tashriflarda yangi narx ishlaydi.
3. Oldin hisoblangan qabul va saqlangan tashrif narxi o‘zgarmaydi. Klinikadagi haqiqiy narxnomani tasdiqlab kiriting.

**28. Xodimlar va shaxsiy hisoblar**

Rollar: Administrator. Bo‘lim: Sozlamalar.

1. Sozlamalar → Xodimlar orqali har bir xodimga alohida login va vazifasiga mos rol bering.
2. Shifokorga bo‘lim, ish kunlari va vaqtni belgilang. Ketgan xodim hisobini faolsizlantiring; tarixini o‘chirmang.
3. Parol tiklansa vaqtinchalik parolni xodimga shaxsan bering; birinchi kirishda almashtiradi. API yoki bot tokenini xodim profiliga yozmang.

**29. Qaytarim va xarajatlarni tasdiqlash**

Rollar: Administrator. Bo‘lim: Kassa va to‘lovlar.

1. Kassa yoki Harakatlar tarixida kutayotgan tasdiqlash so‘rovini oching; summa, sabab va so‘rovchini tekshiring.
2. Tasdiqlang yoki sabab bilan rad eting. Tasdiqdan keyin so‘rovchi xodim operatsiyani bir marta bajaradi.
3. Pul yozuvlari tarixdan o‘chirilmaydi. Xizmat haqini bekor qilish va qaytarim alohida amallar; kvitansiya nusxasi saqlanadi.

**30. Zaxira nusxasi va tiklash**

Rollar: Administrator. Bo‘lim: Sozlamalar.

1. Sozlamalar → Zaxira olish tugmasi yaxlit SQLite nusxa yaratadi. Nusxani yuklab, boshqa xavfsiz joyga saqlang.
2. Ishlab turgan bazaning faqat bitta asosiy faylini oddiy ko‘chirish zaxira o‘rnini bosmaydi. Nusxa ham maxfiy bemor ma’lumotini saqlaydi.
3. Tiklashni mas’ul texnik serverni to‘xtatib, mavjud bazani saqlab va nusxani tekshirib bajaradi. Hozir bir tugmali avtomatik tiklash yo‘q.

**31. Harakatlar tarixi va nazorat**

Rollar: Administrator, Rahbar. Bo‘lim: Harakatlar tarixi.

1. Harakatlar tarixida amal, xodim, vaqt va tegishli yozuvni tekshiring.
2. Tafsilotlarda oldingi/yangi qiymatlar yoki sabab ko‘rsatiladi. Ko‘proq tarix uchun Eski yozuvlarni yuklashni bosing.
3. Administrator audit eksporti va xabarnomalarni tekshiradi. Kassa, bank va terminalni ham alohida solishtirib boring.

**32. AI va Telegram ulanishlari**

Rollar: Administrator. Bo‘lim: Ulanishlar.

1. API va bot kalitlari serverdagi .env fayliga qo‘yiladi. Kalitni chatga yoki brauzerga kiritmang.
2. AI avval Gemini, keyin ruxsat berilgan DeepSeek zaxirasini sinaydi. Kvota yoki tarmoq xatosida mahalliy qo‘llanma ishlashda davom etadi.
3. Gemini bepul tarifi cheklangan; DeepSeek API pulli bo‘lishi mumkin. Pulli zaxira alohida yoqiladi. Telegram kirishi uchun haqiqiy bot va HTTPS sayt kerak.

**33. Kassir / registrator: bemordan chekkacha**

Rollar: Administrator, Rahbar, Kassir / registrator. Bo‘lim: Bemorlar.

1. Kassa va to‘lovlarda smenani oching. Bemorlar → Bemor va tashrif yozish. Yangi yoki mavjud bemorni tanlang.
2. Shifokor, vaqt, xizmat va miqdorlarni belgilang. Kassir uchun to‘liq to‘lov summasi avtomatik chiqadi; avans chegiriladi.
3. Naqd, karta yoki o‘tkazmani tanlang. Pulni tekshirib Saqlash va chekni ochishni bosing. Bemor shifokorning kutayotgan navbatiga tushadi.
4. Chekda DiHome, telefon, chek raqami, bemor, shifokor, qabul va to‘lov vaqti, xizmatlar, miqdor va narxlar chiqadi. 58 mm, 80 mm yoki A4 / PDF ni tanlang.
5. Login va parollar o‘zgarmaydi. Kassir pul yozuvini o‘zgartira olmaydi. Xatoda rahbarga sababli qaytarish yoki bekor qilish so‘rovi yuboring. Eski hisoblar o‘chirilmaydi.


**Yangi yo‘nalish va narxlarni tayyorlash — 0.6.1**

1. Sozlamalar → Narx kutilayotgan xizmatlar.
2. Kerakli xizmat yonidagi Xizmat narxini tasdiqlashni oching.
3. Klinikadan olingan haqiqiy musbat narxni kiriting va saqlang. Xizmat faol narxnomaga o‘tadi.
4. Haqiqiy shifokorga shaxsiy hisob oching va to‘g‘ri bo‘limga biriktiring. Shifokor tariflarida xizmatlar mavjudligini tekshiring.

Bo‘limlar sahifasida shifokor biriktirilmaganligi va narx kutilayotgani ko‘rinadi. Narxni tasdiqlash faqat administratorga ruxsat etilgan. AI qo‘llanmasiga shu tartib ham kiritilgan. 5 til: ingliz, rus, o‘zbek lotin, kirill va yangi lotin varianti.

Telefon/manzil va avvalgi narxlar qayta yozilmagan. Shifokorlar, bemorlar, moliyaviy yozuvlar va chek nusxalari yangilashdan oldingi zaxira bilan solishtirildi, saqlangan. Yangi narxni 175 000 so‘m qilib ko‘rish faqat vaqtinchalik sinov bazasida bajarilgan; bu klinikaning haqiqiy narxi emas va asosiy bazaga yozilmagan.

Tekshiruv: 146 avtomatik test muvaffaqiyatli; keyingi AI qo‘llanmasi o‘zgarishi bo‘yicha 19 ta tegishli test ham muvaffaqiyatli. Sintaksis va baza yaxlitligi tekshirildi. Brauzerda narxni faollashtirish, asosiy bo‘limlar va besh til tekshirildi. Ilova konsolida xato topilmadi; brauzer kengaytmasi xatolari ilovadan tashqarida edi.
