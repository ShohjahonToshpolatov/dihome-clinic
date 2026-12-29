# DiHome 0.13.0 — AI Kassa nazorati

[Windows yangilovchi EXE](../downloads/DiHome-AI-Cash-Monitor-Setup.exe)

Bu versiya oldingi odam aniqlash / 60 soniya faollik / 5 daqiqa CRM ro‘yxati tekshiruviga pul va karta harakatini tahlil qilishni qo‘shadi. AI natijasi tekshiruvga yordam beradi; to‘lov yoki aybni tasdiqlamaydi. Aniqlik kamera burchagi, banknotaning ko‘rinishi, yoritish va modelga bog‘liq. Haqiqiy videoda qabul sinovisiz ishga tayyor deb hisoblamang.

## O‘rnatish

1. EXE’ni **klinika server kompyuterida** oching. Oldingi launcher mavjud bo‘lsa ham yangi 0.13.0 birinchi safar yangilash oynasini ochadi. Eski papka, original SQLite baza va mavjud CRM manzilini tekshiring; admin parolini o‘zingiz kiriting.
2. Mavjud Agent kamerasi rejimi avtomatik tanlangan. Reception Agent ID odatda **1**, Kassa D24 Agent ID odatda **2**; NVR kanal raqami 24 bilan aralashtirmang. Mavjud Kassa konfiguratsiyasi saqlanadi yoki aniq boshqariladigan D24 qurilmasi nomi/izohi orqali topiladi. Faqat u hali yo‘q bo‘lsa “Kassa D24 ni avtomatik qo‘shish”ni tanlab NVR hisobini kiriting.
3. Test bemorlarni tozalash **o‘chiq** qolsin. Yangilash oldidan ishlayotgan bazaning zaxirasi va kod/.env nusxasi olinadi. Mavjud bemorlar, to‘lovlar, xizmatlar, printer, Agent litsenziyasi, Caddyfile va CA saqlanadi.
4. Mahalliy AI o‘rnatish tanlangan bo‘lsa, rasmiy Ollama Windows distributivi va **qwen2.5vl:7b** modeli yuklanadi. Modelning o‘zi taxminan **6 GB**. Kamida 16 GB RAM, distributiv/model uchun yetarli disk va internet kerak; GPU tezlikni yaxshilaydi. “Ikki daqiqada” tugashi kafolatlanmaydi. Resurs/yuklash xatosida CRM ishlaydi, ammo AI tayyor deb ko‘rsatilmaydi. Mahalliy xizmat allaqachon bo‘lsa qayta o‘rnatilmaydi.
5. CRM → **Kamera nazorati → AI Kassa nazorati → AI va kamera hududini sozlash**. Kamera 1 uchun kadrni oching, pul/karta bilan ishlanadigan hudud ustida to‘rtburchak chizing va **Hududni saqlash**ni bosing. Kerak bo‘lsa kamera 2 uchun takrorlang. Bemor hujjatlari va keraksiz hududlarni tashqarida qoldiring. Hudud belgilanmaguncha tahlil yoqilmaydi.
6. “AI ulanishini tekshirish” → model holatini tekshiring. “Tahlilni yoqish” → sozlamalarni saqlang. Person hodisalari kelayotganini va tahlil ishlarini tekshiring.
7. Pul uzatish, karta/chek/telefon uzatish, bo‘sh qo‘lni cho‘ntakka solish va pul harakatining to‘silishi kabi nazoratli sinovlar o‘tkazing. Har bir hodisa va CRM natijasini inson baholasin. Muhim hodisalar o‘tkazib yuborilsa, tizimni nazoratsiz ishlatmang.

Server yoqilgan va uyqu rejimi o‘chirilgan bo‘lishi kerak. DiHomeClinic va yangi o‘rnatilgan mahalliy Ollama uchun DiHomeLocalAI startup vazifalari ishlaydi. Agent ham o‘z xizmati sifatida ishlashi kerak. Boshqa kompyuterda Edge yopilishi server xizmatlarini to‘xtatmaydi.

## Haqiqiy ishlash tartibi

- Mavjud Agent DVR **person** hodisasi autentifikatsiyalangan loopback webhook orqali CRMga keladi. Tanlangan kameralar va hududlar uchungina AI ishi rejalashtiriladi. Default 30 soniya tanaffus, ko‘pi bilan 4 navbatdagi ish, bir vaqtda bitta tahlil.
- Har ishda 2 soniyalik oraliqda 4 ta **jonli** kadr olinadi; faqat owner belgilagan to‘rtburchak kesilib modelga beriladi. Bu uzluksiz videoning to‘liq tahlili emas: kadrlar orasidagi yoki ish boshlanishidan oldingi harakat ko‘rinmasligi mumkin. Eski webhook uchun hozirgi kadrni eski vaqt deb ko‘rsatmaydi; kechikkan ishlar bekor qilinadi.
- Agent DVR’ning hujjatlashtirilgan `getObject` va `liveimage.jpg` API’lari ishlatiladi. Agent Ask AI’ning standart sozlamalari o‘zgartirilmaydi. Strukturali JSON, alohida ROI va ketma-ket kadrlar uchun **DiHome o‘z vision adapterini** ishlatadi; Agent native Ask AI avtomatik sozlandi deb da’vo qilinmaydi.
- Default mahalliy Ollama. Mahalliy OpenAI-mos LM Studio/vLLM ham sozlanadi. OpenAI Responses va Gemini generateContent adapterlari owner API kaliti va alohida tashqi qayta ishlash roziligi bilan ishlaydi. **Tashqi AI default o‘chiq.** Model nomini hisobingizda mavjud vision modelga mos kiriting. Xizmat narxi Agent obunasidan alohida; boshqa provayderlar uchun adapter talab qilinadi.
- Pul qabul qilish/uzatish, tortmaga qo‘yish/olish, cho‘ntak/sumkaga qo‘yishga o‘xshash ko‘rinadigan harakatlar, noaniq harakat va karta uzatish tasniflanadi. Noaniq/to‘liq bo‘lmagan pul dalili yuqori ustuvorlikka ko‘tarilmaydi. Model bahosi isbotlangan ehtimollik emas.
- Default CRM oynasi: tahlil boshlanganidan 2 daqiqa oldin va undan keyin **5 daqiqagacha**. Naqd, karta, qaytarish va chiqim alohida ko‘rsatiladi. Smenalar, yangi bemor/qabul soni va tegishli audit kontekst sifatida olinadi. Tortmadan pul olishda naqd refund/chiqim yozuvi qidiriladi. Alohida sensor yoki terminal tasdig‘i yo‘q. Yaqin yozuv aynan tasvirdagi odamga tegishli deb olinmaydi. Moliyaviy yozuvlar AI tomonidan yaratilmaydi yoki o‘zgartirilmaydi.
- Yuqori ustuvorlik — pulning cho‘ntak/sumkaga o‘tishi bo‘yicha yetarli model dalili; o‘rta — aniqroq pul/karta harakati va yaqin mos turdagi yozuv topilmasligi; past — oddiy/noaniq holat yoki boshqa kontekst. CRM oynasi tugagach baholash va ogohlantirish qayta ishlanadi (odatda 30 soniya ichida). Yuqori ham tasdiqlangan o‘g‘rilik emas.
- Takroriy event ID bir marta qayta ishlanadi; bir kameradagi bir turdagi 60 soniya ichidagi qaytariq birlashtiriladi. Bu bir vaqtdagi alohida harakatlarni ham birlashtirishi mumkin.
- Faqat admin/owner panelga, kalit sozlashga va tekshiruvga kira oladi. O‘chirish API’si yo‘q. Tekshiruv holati/izohi va reviewer/vaqt auditga yoziladi.
- Telegram matnli xabarlari owner **alohida yoqqanda** mavjud integratsiya orqali yuboriladi. Tasvir, bemor ma’lumoti yoki ayblov yuborilmaydi. Bot va owner ulanishi avval sozlangan bo‘lishi kerak.
- To‘liq kadrlar diskka saqlanmaydi. Video havolasi Agent timeline’ini vaqt oralig‘ida ochadi; bu yozuv mavjudligini kafolatlamaydi. Agent/NVR yozuvlari va saqlash muddatini alohida tekshiring.

## Kalitlar va xizmat holati

API kalitlari va ixtiyoriy Agent API hisobi SQLite JSON sozlamalarida/JS’da ko‘rsatilmaydi. Ular original DB yonidagi `private/cash-ai-secrets.json`da AES-256-GCM bilan shifrlanadi; lokal kalit alohida faylda. EXE bu katalogni SYSTEM/Administrators uchun cheklaydi. Mahalliy administrator serverdagi ma’lumotlarga baribir kira oladi. Maxfiy katalogni va uning kalitini GitHubga yubormang; zaxiralarni ham himoyalang.

Panel alohida **o‘chiq**, **hali tekshirilmagan**, **tahlil qilinmoqda**, **oxirgi tahlil bajarildi** yoki **xato** holatini ko‘rsatadi. “Oxirgi tahlil bajarildi” kamera/modelning hozir doim ishlayotganini yoki aniqlikni kafolatlamaydi. Offline kamera yoki noto‘g‘ri JSON uchun soxta muvaffaqiyat/hodisa yaratilmaydi. Model ulanish testi vizual sifat testi emas.

## Ortga qaytarish

Yangilash muammosida DiHomeClinic’ni to‘xtating, `backups/camera-update-VAQT`dagi oldingi `src`, `public`, `scripts`, `package.json` va `package-lock.json`ni qaytaring, `npm ci --omit=dev`ni bajaring va xizmatni qayta ishga tushiring. Yangi `cash_ai_*` jadvallari qo‘shimcha; oldingi kod ularni ishlatmaydi. Ish davomida yangi moliyaviy yozuvlar tushgan bo‘lsa, eski DB nusxasini ko‘r-ko‘rona qaytarmang. Original bazani alohida himoyalangan backupdan tiklash moliyaviy ma’lumotlarni solishtirishni talab qiladi. Mahalliy AI xizmatini to‘xtatish uchun faqat DiHomeLocalAI vazifasini to‘xtating; Agent/NVR’ni reset qilmang.

## Rasmiy manbalar

- [Agent DVR AI sozlamalari](https://www.ispyconnect.com/docs/agent/ai-config)
- [Agent DVR API](https://www.ispyconnect.com/docs/agent/api)
- [Agent DVR mahalliy/tashqi AI](https://www.ispyconnect.com/docs/agent/ai-servers)
- [Ollama qwen2.5vl model hajmlari](https://ollama.com/library/qwen2.5vl)
- [Ollama chat API](https://docs.ollama.com/api/chat)
- [OpenAI vision](https://developers.openai.com/api/docs/guides/images-vision)
- [Gemini image understanding](https://ai.google.dev/gemini-api/docs/image-understanding)

Reliz sinovlari dastur oqimi, ruxsat, model JSON validatsiyasi, hudud kesilishi, idempotent hodisalar, CRM korrelyatsiyasi va Windows forma/PowerShell tekshiruvlarini qamrab oladi. Klinikadagi haqiqiy tasvir bilan aniqlik sinovi va to‘liq o‘rnatish masofadan tasdiqlanmagan.
