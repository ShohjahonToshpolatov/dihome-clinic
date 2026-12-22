**Joriy holat — 0.5.1:** Gemini API kaliti serverdagi maxfiy .env ga joylandi va gemini-3.5-flash-lite orqali DiHome yordamchi API’sida haqiqiy javob olindi (mode=ai, provider=gemini). DeepSeek kaliti ham tekshirildi va saqlandi; hisob balansi 0 USD, pulli zaxira o‘chiq. 134 avtomatik test o‘tdi. Kalitlarning o‘zi ushbu hujjatga yoki manba arxiviga kiritilmagan. Quyidagi oldingi kalitsiz holat tarixiy tekshiruvga tegishli.

**DiHome 0.5.0 — rolga mos AI yordamchi va to‘liq qo‘llanma**

Ishlayotgan manzil: http://localhost:5081. Loyiha: `D:\ShifoClinic`.

Pastki o‘ngdagi AI yordamchi tugmasi barcha 9 rol uchun qo‘shildi. Savol-javob, rolga mos 32 mavzuli qo‘llanma, qo‘llanma qidiruvi va bo‘limga o‘tish havolalari bor. Har bir rol faqat tegishli mavzularni oladi. Tizim tili bilan birga 5 til ishlaydi.

**Hozirgi holat**

Kalitlar hali kiritilmagan. Hozir mahalliy qo‘llanma rejimi ishlaydi; u generativ AI emas. Gemini va DeepSeek ulanishlari tayyor, lekin haqiqiy API kaliti bilan sinov bajarilmagan. Gemini kvotasi/xatosida alohida ruxsat berilgan DeepSeek zaxirasiga o‘tish, hammasi ishlamasa mahalliy qo‘llanmaga qaytish test API javoblari bilan tekshirildi.

DeepSeek API bepul veb-chat bilan bir xil emas va to‘lov hisoblanishi mumkin. Shu sabab `.env` da `CLINIC_AI_ALLOW_PAID_FALLBACK=0`. Pulli/kredit sarflaydigan zaxira faqat 1 qilib yoqiladi. Gemini kaliti ham free tier loyihadan olingan bo‘lishi kerak; ilova provayderdagi billingni tekshirmaydi. Kunlik limit 100 provayder urinishi, 0 = faqat qo‘llanma. Bu pul limiti emas.

**Ruxsat va maxfiylik**

Rol autentifikatsiyalangan sessiyadan olinadi, so‘rovdagi boshqa rol hisobga olinmaydi. API autentifikatsiya, CSRF va birinchi parol talabi bilan himoyalangan. Provayderga faqat rolga ruxsat etilgan maqolalar yuboriladi; model ruxsat berilgan maqola IDlarini tanlaydi, javob qadamlarini server qo‘llanmadan oladi. Modelning ixtiyoriy amali, havolasi va tibbiy tavsiyasi bajarilmaydi.

Bemor bazasi va klinika hujjatlari AIga yuborilmaydi. Yozilgan savol tashqi AI yoqilganda provayderga yuboriladi, shuning uchun savolga bemor yoki maxfiy ma’lumot kiritmang. Oddiy telefon/karta/kalit andozalari bloklanadi, lekin barcha shaxsiy ma’lumotni topish kafolati yo‘q. Chat serverga yozilmaydi, oynaning xotirasida saqlanib, chiqishda tozalanadi. Faqat kun/provayder urinish soni bazada qoladi.

Shakl ochiq bo‘lsa yordamchi yashiriladi, saqlash tugmasini yopmaydi. Qo‘llanmani shakl ochishdan oldin o‘qing.

**Tekshiruv**

133 avtomatik test o‘tdi, sintaksis va joriy/zaxira baza yaxlitligi tekshirildi. Kassirga to‘lov bo‘yicha javob berildi, shifokor vazifasi rad etildi; shifokorga ko‘rik yozuvi tushuntirildi, xodim loginini ochish rad etildi. Hisobdan chiqishda chat yo‘qoldi va xabarlar 0 bo‘ldi. Brauzerda 5 til, qo‘llanma qidiruvi va 375 px mobil kenglik tekshirildi. Mobil panel sahifa ichida joylashdi, konsol xatosi topilmadi.

Oldingi moliyaviy va klinik ma’lumotlar saqlandi. Yordamchi sinovida bemor yoki to‘lov yozuvi yaratilmagan. Asosiy server 5081 da ishlayapti; vaqtinchalik sinov serveri to‘xtatildi. Docker bu bosqichda build/run qilinmadi.

Yakuniy tekshirilgan zaxira: `D:\ShifoClinic\backups\clinic-2026-12-22T12-05-49-718Z.sqlite`. Zaxira maxfiy saqlanadi, manba arxiviga qo‘shilmaydi.

**Fayllar**

- `DiHome-toliq-foydalanish-yoriqnomasi.md` — login, rollar va barcha modullar bo‘yicha to‘liq amaliy qo‘llanma.
- `AI-yordamchi-qollanma.md` — Gemini/DeepSeek kalitlari, almashish, limit va maxfiylik.
- `evidence/assistant/` — brauzer ekranlari, test va yaxlitlik natijalari.
- `DiHome-manba-kodi.zip` — 0.5.0 manba va testlar, API kalitlari va bemor bazasisiz.

Tizim hali mahalliy pilot; AI qo‘shilishi real klinika qabul sinovi, hosting/HTTPS, tashqi zaxira, tiklash va xavfsizlik tekshiruvini almashtirmaydi.
