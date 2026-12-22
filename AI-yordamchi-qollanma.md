**DiHome AI yordamchi — Gemini va DeepSeek sozlamalari**

Joriy holat: Gemini kaliti serverda sozlangan, gemini-3.5-flash-lite orqali haqiqiy yordamchi javobi olindi. DeepSeek kaliti to‘g‘ri, lekin balans 0 USD va pulli zaxira o‘chiq. To‘liq provayder almashishi avval test javoblari bilan tekshirilgan; hozir DeepSeek orqali generatsiya bajarilmadi.

**Kalitlar uchun joy**

`D:\ShifoClinic\.env` fayli yaratildi. `.env.example` umumiy namuna; `.env` esa maxfiy va manba arxiviga kiritilmaydi.

```dotenv
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-flash
CLINIC_AI_ALLOW_PAID_FALLBACK=0
CLINIC_AI_DAILY_LIMIT=100
```

1. Gemini API kalitini [Google AI Studio](https://aistudio.google.com/api-keys) orqali o‘zingiz oling va GEMINI_API_KEY qiymatiga qo‘ying. Kalitni chatga yubormang.
2. Bepul ishlatish uchun provayderdagi loyiha ham free tier bo‘lishi kerak. Ilova billing holatini tekshira olmaydi: pulli loyihaning kaliti qo‘yilsa provayder o‘z tarifida hisoblaydi. Ilova tarifni avtomatik yangilamaydi.
3. DeepSeek kalitini o‘zingiz olsangiz DEEPSEEK_API_KEY ga qo‘ying. DeepSeek API bepul veb-chat bilan bir xil emas, tokenlar bo‘yicha hisoblanadi. Promo kredit borligi doimiy bepul API degani emas.
4. DeepSeek orqali pulli yoki kredit sarflaydigan zaxira so‘rovlariga rozi bo‘lsangiz CLINIC_AI_ALLOW_PAID_FALLBACK=1 qiling. 0 holatda DeepSeek kaliti yozilgan bo‘lsa ham unga so‘rov yuborilmaydi.
5. Serverni qayta ishga tushiring. Shu kompyuterda ochilgan saytni yangilang va AI yordamchidan oddiy savol bering. AI sozlangan yozuvi kalit mavjudligini bildiradi; kalitning haqiqiyligini birinchi so‘rov aniqlaydi.

**Almashish tartibi**

Gemini → xatoda yoki limitda ruxsat etilgan DeepSeek → ikkalasi ishlamasa mahalliy qo‘llanma. So‘rov kamida bitta provayderda muvaffaqiyatli yakunlansa ikkinchisiga yuborilmaydi. Xato bergan provayder 60 soniya tanaffus qiladi, keyin yana sinab ko‘riladi. Har bir tarmoq so‘rovi 10 soniyagacha kutiladi. Javob ruxsat etilmagan qo‘llanma maqolasini tanlasa qabul qilinmaydi.

CLINIC_AI_DAILY_LIMIT butun ilovaning Toshkent sanasi bo‘yicha provayder urinishlari soni; hisob restartdan keyin ham saqlanadi. 0 tarmoq so‘rovini to‘xtatadi va mahalliy qo‘llanmani qoldiradi. Bu pul miqdori bo‘yicha billing limiti emas. Provayder hisobida alohida limitlarni ham o‘zingiz belgilang. Kalitlar bir klinika serveri orqali ishlatiladi, brauzerlarga tarqatilmaydi.

**Maxfiylik va vazifa chegarasi**

Yordamchi faqat dasturdan foydalanish bo‘yicha. Bemor bazasi yoki hisoblari o‘qilmaydi. Rol sessiyadan olinadi, xodim savolda o‘zini boshqa rol deb yozishi huquqni almashtirmaydi. Tashqi modelga savol va faqat shu rolga ruxsat etilgan qo‘llanma yuboriladi. Gemini free tier ma’lumotdan mahsulotni yaxshilashda foydalanishi mumkin; haqiqiy bemor ma’lumotini savolga kiritmang. Identifikator andozalarini tekshirish to‘liq maxfiylik filtri emas.

Javoblar qo‘llanma qadamlaridan tuziladi; modelning ixtiyoriy erkin amallari bajarilmaydi. Tizim shifokor qarorini almashtirmaydi. Suhbat serverga yozilmaydi, lekin tashqi provayder yoqilganda uning ma’lumot siyosati amal qiladi. Qo‘llanma doim mavjud; AI ulanmasa ish to‘xtamaydi.

**Rasmiy manbalar**

- [Gemini tariflari va free tier](https://ai.google.dev/gemini-api/docs/pricing)
- [Gemini generateContent API](https://aistudio.google.com/api-reference/generate-content/generate-content)
- [DeepSeek tariflari](https://api-docs.deepseek.com/quick_start/pricing/)
- [DeepSeek JSON javoblari](https://api-docs.deepseek.com/guides/json_mode/)

Model nomlari .env orqali almashtiriladi. Provayder tariflari, limitlari va model mavjudligi o‘zgarishi mumkin; yangi kalitni yoqish oldidan hisobingizdan tekshiring.
