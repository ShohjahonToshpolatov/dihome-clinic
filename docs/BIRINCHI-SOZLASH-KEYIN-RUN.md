# Ishlayotgan LAN + Caddy: birinchi sozlash, keyin ishga tushirish

Fayl: `downloads/DiHome-Server-Launcher.exe`. Asosiy rejim mavjud klinikani yangilaydi. **YANGI o‘rnatish**ni yoqmang: oldingi owner/server, kassir, baza va hisoblar saqlanishi kerak.

## Birinchi safar

1. Serverdagi mavjud DiHome va Caddy ishlayotgan bo‘lsin. Faqat server kompyuterda EXE’ni oching. Administrator/UAC ruxsati kerak. Eski loyiha papkasini va haqiqiy bazani tanlang, owner hisobini kiriting.
2. **DiHome manzili:** avval kassirda ishlagan aniq HTTPS manzil. Masalan, aynan shu manzil ishlagan bo‘lsa `https://192.168.1.70`. Kompyuterda manzilning sertifikati ishonchli bo‘lsin. HTTPS ogohlantirishini chetlab o‘tmang.
3. **Mavjud Caddyfile:** avval ishlatilgan fayl, odatda `C:\Caddy\Caddyfile`. Shu papkada `caddy.exe` ham bo‘lishi kerak. Boshqa joyga o‘rnatilgan bo‘lsa haqiqiy manzilini kiriting.
4. Kamera ma’lumotlari bo‘lmasa kamera belgisini o‘chiq qoldiring. O‘rnatish va ulashni bosing. Zaxira, kodni yangilash va DiHome startup yaratiladi. Caddyfile tahrirlanmaydi; avvalgi jarayon foydalanuvchisining Caddy CA saqlash joyi aniqlanadi va yangi startup task shu joydan foydalanadi.
5. Caddy oldin maxsus data joyi/xizmat hisobi bilan o‘rnatilgan va aniqlash imkonsiz bo‘lsa, installer to‘xtaydi. Boshqa CA yaratib kassirdagi HTTPSni yashirin buzmaydi. Bu holda IT mas’uli maxsus storage’ni tekshirishi kerak.

Natija: public Desktop’da **DiHome** va **DiHome-Sozlash** yorliqlari; loyiha ichida `DiHome.exe`; sozlash holati `C:\ProgramData\DiHomeLauncher\state.json`. Bu faylda parollar yo‘q. Papka administrator/SYSTEM uchun cheklangan.

## Keyingi safar

O‘sha EXE yoki **DiHome** yorlig‘i ishlayotgan Node’ni tekshiradi; kerak bo‘lsa `DiHomeClinic`, HTTPS uchun `DiHomeCaddy` task’ini ishga tushiradi va avvalgi manzilni ochadi. Bazani yangidan yaratmaydi va qayta o‘rnatmaydi. Windows qayta yoqilganda ham startup tasks ishlaydi, login bo‘lmasa ham server qismlari ko‘tariladi. Power/Wi-Fi/Windows yoki sertifikat muammosi bo‘lsa tekshiruv xato ko‘rsatishi mumkin; haqiqiy restart sinovi klinikada bajariladi.

Kamera/keyingi yangilash uchun **DiHome-Sozlash** yoki EXE’ni `/setup` argumenti bilan oching. Eng yangi yuklangan EXE bilan yangilash ham `/setup` orqali bajariladi; oddiy ochish — ishga tushirish.

## IP qayta yoqilganda o‘zgarmasligi

**IP’ni router tarqatadi. EXE router sozlamasiga kirish huquqisiz bir xil IP’ni kafolatlay olmaydi.** Amaldagi IPni o‘zboshimcha Windows static IP qilib qo‘yish konflikt chiqarishi mumkin; installer tarmoqni o‘zgartirmaydi.

Router mas’uli quyidagini bir marta qiladi:

1. Serverning haqiqiy faol Wi-Fi/Ethernet adapterining **MAC** va ishlayotgan **IPv4** manzilini oladi. Installer ularni `C:\ProgramData\DiHomeLauncher\Network-info.txt`ga yozadi.
2. Routerda **DHCP Reservation / Address Reservation / Static Lease** bo‘limiga kiradi.
3. Aynan shu MAC’ga aynan amaldagi server IP’sini band qiladi. Wi-Fi’da shu tarmoq uchun random hardware address yoqilgan bo‘lsa, MAC barqarorligini IT mas’uli tekshiradi.
4. Server va router qayta yoqilgach IP saqlanganini tekshiradi. Kassirdan avvalgi HTTPS manzilga kirib haqiqiy to‘lov/chek oqimini tekshiradi.

Bu aynan shu router/tarmoq uchun. Router almashtirilsa, adapter o‘zgarsa yoki boshqa Wi-Fi ishlatilsa, reservationni yangidan tekshirish kerak. Server uyquga ketmasin. Elektr/tarmoq bo‘lmaganda hech qanday EXE uzluksiz ishlashni kafolatlamaydi.

## Kassir va Xprinter Q80A

Printer **kassir kompyuteriga USB** orqali ulanadi. Drayver ham kassirda. Kassir faqat brauzerdan serverning avvalgi HTTPS manziliga kiradi. Chekda 80 mm, Windows printerida mos qog‘oz kengligi, Scale 100%, chetlar None, Headers/footers Off tanlanadi. Bitta nusxa bilan matn kesilmasligini sinang. Serverga printer ulash yoki kassirga Node/Agent o‘rnatish kerak emas.

## Kamera va to‘lov

Registrator modeli, lokal IP, login/parol, reception kanal raqami va shu kanalning RTSP URL manzilini ustadan oling. So‘ng **DiHome-Sozlash**da kamera belgisini yoqib kiriting. Agent DVR o‘rnatiladi; biznes litsenziyasi, Internal AI modeli, hudud va disk limitlari joyida yakunlanadi. Person alert → DiHome hodisasi → vaqt videosi ketma-ketligini sinang. Kamera hali haqiqiy qurilmada sinalmagan; avtomatik o‘g‘rilik xulosasi yo‘q.

Agent DVR biznes foydalanishi Basic’dan **$7.95/oy** (2026-12-26 tekshiruv), [rasmiy narx](https://www.ispyconnect.com/buy). Hozirgi person hodisalari uchun undan boshlash mumkin; odam sanash/heatmap Standard’da. OpenAI/Gemini API oddiy lokal aniqlash uchun majburiy emas. Chek formatining alohida obunasi yo‘q; fiskal/OFD integratsiyasi qo‘shilmagan.

## Tekshiruv chegarasi

Kod/sintaksis, yangi o‘rnatma, kamera API va Caddy rejalashtirish testlari bor. Haqiqiy Caddy task registratsiyasi, klinika root CA, DHCP reservation, restart, printer va kamera shu klinikada sinovdan o‘tadi. Ishlab chiqish kompyuterida Caddy/Windows startup tasks o‘rnatilmadi.
