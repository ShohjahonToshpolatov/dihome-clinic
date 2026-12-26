# DiHome Camera Setup.exe

Windows 10/11 x64, .NET Framework 4.8. Birinchi sozlashda internet va administrator huquqi kerak. EXE Node.js/Agent DVR'ni rasmiy manbadan yuklaydi; ichiga ularning dasturlari yoki litsenziyasi qo‘shilmagan. Yuklangan o‘rnatuvchi imzosi tekshiriladi. Bizning EXE hozircha raqamli sertifikat bilan imzolanmagan.

## Foydalanish

1. Eski DiHome production serveri 5081 portda ishlayotganida EXE’ni oching. UAC administrator ruxsatini so‘raydi.
2. **Eski DiHome papkasini** va **asl ishchi SQLite bazasini** tanlang. Papkada `.env` bo‘lishi kerak. Eski bazani taxmin bilan tanlamang.
3. Owner login/parolini va reception kamerasining RTSP manzili, kamera login/parolini kiriting. RTSP — kamera/registratorning lokal video manzili; telefon ilovasidagi QR-kod uning o‘rnini bosmaydi.
4. O‘rnatishga rozilik katagini belgilang va **O‘rnatish va ulash** ni bosing.

O‘rnatuvchi owner hisobini tekshiradi, API orqali zaxira oladi, tanlangan DiHome serverini to‘xtatadi, kodni yangilaydi, Node 24 yetishmasa o‘rnatadi, paketlarni tayyorlaydi, startup task yaratadi va serverni ishga tushiradi. Agent DVR yetishmasa rasmiy 8.4.4 installerini o‘rnatadi; reception kamerasi API orqali qo‘shiladi. Parollar oynadan tozalanadi; vaqtinchalik sozlama fayli administrator/SYSTEM ruxsatli papkada bo‘lib, yakunda o‘chiriladi.

Yangi `CLINIC_AGENT_POLL=1` rejimida DiHome Agent’dagi **person tegi bor alertlarni** har 5 soniyada olib turadi. Uchta Action, batch bridge yoki kamera ulash kalitini qo‘lda kiritish talab qilinmaydi. Avvalgi bridge Actions bilan polling’ni birga ishlatmang, aks holda bir voqea ikki manbadan kelishi mumkin. Polling faqat localhost Agent uchun; API himoyalangan bo‘lsa, mavjud `.env`ga `CLINIC_AGENT_USER` va `CLINIC_AGENT_PASSWORD`ni server egasi sozlashi kerak. Installer bu holatda avtomatik himoyani o‘chirmaydi.

## Joyida qoladigan tekshiruvlar

- Agent DVR biznes litsenziyasini egasi faollashtiradi; installer sotib olmaydi.
- Agent’da **Internal AI modeli**, `person` aniqlashi va reception hududini tekshiring. API’da local model o‘rnatish/aktivatsiya to‘liq kafolatlanmaydi. Kerak bo‘lsa bir marta Agent oynasida model tanlanadi.
- Video yozuvi va disk saqlash limitini joyida belgilang. Installer yozuvni motion/detection rejimida qo‘shadi; cheklanmagan 24/7 yozuvni avtomatik yoqmaydi.
- Haqiqiy odam bilan person alert yarating va DiHome’da ko‘ring. **Shu tekshiruvsiz “to‘liq tayyor” deb topshirmang.** Kamera, litsenziya/model tayyor bo‘lmasa installer tugagan amallarni ko‘rsatadi va yakunlash kerakligini bildiradi.
- Asl server boshqa portda, boshqa manzilga o‘rnatilgan yoki uning jarayoni ishonchli aniqlanmasa, installer to‘xtaydi. “Eski konsolni Ctrl+C bilan yoping” deyilsa, yoping va yana bosing. Boshqa Node jarayonlari o‘ldirilmaydi.
- Agent o‘rnatilganda yangi LAN firewall ruxsati qo‘shilmaydi. Video havolasini shu server kompyuterida oching; boshqa qurilmadan kirish alohida sozlanadi.

Kompyuter uyquga ketmasligi kerak; bu sozlama foydalanuvchida qoladi. Elektr/tarmoq uzilgan davrda yoki Agent alert jurnali to‘lib eski eventlar tushib qolsa, polling yo‘qolgan videoni/hodisani tiklamaydi (Agent’dan oxirgi 100 alert olinadi). Bu dastur o‘g‘rilik isbotini avtomatik chiqarmaydi.

## Tekshiruv holati

EXE source’dan kompilyatsiya qilingan. Polling deduplikatsiyasi va person filtriga test bor; avvalgi kassa, kamera va Windows bridge testlari ham qayta bajariladi. Haqiqiy klinika kamerasi yoki litsenziyalangan Agent o‘rnatmasi bu muhitda yo‘q: to‘liq o‘rnatish ssenariysi klinikada tekshirilishi kerak. Installer ishlab chiqilgan kompyuterga tizim xizmati yoki Agent DVR o‘rnatish uchun ishga tushirilmagan.

Build: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer/Build-Setup.ps1 -OutputPath C:\PATH\DiHome-Camera-Setup.exe`.
