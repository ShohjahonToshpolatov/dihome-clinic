**DiHome — Telegramni ulash**

Bot yo‘q bo‘lgani uchun hozir hech qanday haqiqiy Telegram xabari yuborilmadi. Dasturdagi bog‘lash, bir martalik kirish, huquq va xabarnoma oqimi test bot javoblari bilan tekshirildi.

1. Telegramdagi rasmiy BotFather orqali klinika botini oching. Tokenni o‘zingiz saqlang; uni chatga yoki umumiy hujjatga yubormang.
2. `D:\ShifoClinic\.env.example` faylidan `.env` nusxa yarating va o‘zingiz to‘ldiring:

```dotenv
CLINIC_TELEGRAM_TOKEN=BOTFATHER_BERGAN_TOKEN
CLINIC_TELEGRAM_BOT_USERNAME=DiHome_bot_nomi
CLINIC_PUBLIC_URL=https://sizning-klinika-domeningiz.uz
COOKIE_SECURE=1
CLINIC_TRUST_PROXY=1
```

Bu misoldagi nom va domen haqiqiy sozlama emas. Oxirgi ikki qiymat faqat HTTPS reverse proxy to‘g‘ri o‘rnatilganda 1 bo‘ladi; mahalliy HTTP ishida 0 qoldiring. `.env` maxfiy, manba arxiviga va Gitga kiritilmaydi. Serverni qayta ishga tushiring.

3. Telegramdan brauzerga kirish uchun foydalanuvchi ochadigan haqiqiy HTTPS domen va server kerak. `localhost:5081` faqat shu kompyuterni anglatadi. Hozirgi ishda hosting/domen sotib olinmadi, server internetga ochilmadi. HTTPS proxy ilovaga Toshkentdagi server bilan birga yoki xavfsiz ichki ulanish orqali yo‘naltiriladi; ilova portini bevosita internetga chiqarmang.
4. Oddiy login/parol bilan DiHome’ga kiring. Birinchi kirishdagi parolni almashtirishni tugating. Mening hisobim → Telegram hisobini ulash. Botga ko‘rsatilgan `/start KOD` yuboring yoki bot havolasini oching. Kod 15 daqiqa va bir martalik.
5. Keyingi safar botga `/login`. Bot 5 daqiqalik bir martalik HTTPS kirish havolasini beradi. Brauzer sahifasida kirishni tasdiqlash tugmasi bor. Hisob o‘chirilgan yoki dastlabki paroli almashtirilmagan bo‘lsa kirish rad etiladi.
6. Xo‘jayin o‘z Telegramini ulasa keyingi muhim hodisalar haqida xabar oladi. Bemor ma’lumoti/tashxisi xabarga kiritilmaydi; tafsilot tizimda. Ulanishdan oldingi eski xabarlar avtomatik jo‘natilmaydi. Yetkazish xatosida qayta urinish bor; telefon o‘chiq/tarmoq uzilgan holatda bu tezkor yetkazishni kafolatlamaydi.
7. Telefon yo‘qolsa Mening hisobim → Telegramni uzish. Telegramdan ochilgan sessiyalar va ishlatilmagan kirish havolalari bekor bo‘ladi. Boshqa Telegram hisobiga qayta bog‘lash ham oldingi Telegram sessiyalarini yopadi.

Bot polling rejimida ishlaydi: alohida webhook talab qilinmaydi. Shu botni bir vaqtning o‘zida boshqa polling/webhook ilovasida ishlatmang. Hozir faqat xodim kirishi va rahbar hodisalari bor; bemorlarga davolash tafsiloti, avtomatik qayta chaqirish yoki SMS yuborish qo‘shilmagan.
