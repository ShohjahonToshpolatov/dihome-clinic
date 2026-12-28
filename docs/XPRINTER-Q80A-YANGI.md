# Xprinter Q80A: yangi DiHome o‘rnatish

O‘rnatuvchi: `downloads/DiHome-Xprinter-Q80A-Setup.exe`. Windows 10/11 x64, .NET Framework 4.8, administrator huquqi va birinchi o‘rnatishda internet kerak. EXE o‘zimizning raqamli sertifikat bilan imzolanmagan.

## Eng qisqa tartib

1. Server kompyuterda EXE’ni oching. **YANGI o‘rnatish** belgisini qoldiring; masalan `C:\DiHomeClinic` kabi yangi/bo‘sh papka tanlang. Oldingi fayllar bor papka ustiga yozilmaydi. 5081 port band bo‘lsa, oldingi serverni o‘zingiz to‘xtatib yoki yangilash rejimini tanlab davom eting.
2. Login yangi o‘rnatishda **admin**. Yangi 12–128 belgili owner parolini kiriting, saqlab qo‘ying. Boshlang‘ich o‘rnatishda qo‘shtirnoq, bir tirnoq, teskari slash va yangi qator ishlatmang. Baza yangi yaratiladi, demo bemor/to‘lov qo‘shilmaydi. Mavjud bazalar o‘chirilmaydi.
3. Kamera ma’lumotlari hozir yo‘q bo‘lsa, **Kamerani ham o‘rnatish / ulash** o‘chiq qolsin. **O‘rnatish va ulash**ni bosing. Node yetishmasa yuklanadi, paketlar va avtomatik startup sozlanadi.
4. Ochilgan DiHome’ga admin va o‘zingizning parolingiz bilan kiring. Klinikadagi ma’lumotlar, xodimlar va haqiqiy xizmat narxlarini tasdiqlang.

## Xprinter Q80A

- Dastlab printer elektrini va **USB** kabelini serverga ulang. Birinchi o‘rnatishda LAN’dan ko‘ra USB port tanlash osonroq. Rulon: **80 mm**, nominal bosma hudud: **72 mm**; yangi chek CSS profili shu kenglikka mos.
- Windows printeri ishlamasa, [Xprinter rasmiy yuklamalari](https://www.xprintertech.com/Download/XP-Q80AS.html) yoki [80 mm seriya drayveri](https://www.xprinter.net/companyfile/11/)dan aynan model/Windowsga mos drayverni tekshiring. Sahifa boshqa model sarlavhasini ko‘rsatishi mumkin: qurilma stikeridagi Q80A modeliga mosligini tekshirmasdan tasodifiy drayverni o‘rnatmang. Setup ishlab chiqaruvchining drayverini o‘zi tanlab o‘rnatmaydi.
- Windows’dan test sahifa chiqaring. DiHome chek oynasida **80 mm** tanlang. Brauzerda Xprinter’ni tanlab **100%**, **Margins None**, **Headers/footers Off** qiling. Drayver qog‘ozi ham 80 mm bo‘lsin. Qog‘oz tanlovi shu brauzerda eslab qolinadi.
- Birinchi haqiqiy/test muhitidagi chekni chiqarib tekshiring. Haqiqiy bazaga soxta to‘lov yozmang. Avtomatik qirqish va USB/LAN porti drayverga bog‘liq, fizik qurilmada sinash kerak.
- Bu DiHome ichki kvitansiyasi. Fiskal/OFD integratsiyasi va yashirin/savolsiz bosma qo‘shilmagan; odatdagi Print oynasini tasdiqlaysiz.

## Kamera aniqlangach

Qora registrator markasi/modeli, lokal IP, login/parol, reception kanal raqami va **shu kanalning RTSP URL** manzilini o‘rnatgan ustadan oling. Kompyuter va registrator bir lokal tarmoqda bo‘lsin. QR-kod o‘zi yetmaydi. Parollarni GitHub yoki ommaviy chatga tashlamang.

EXE’ni qayta ochib **YANGI o‘rnatish**ni o‘chiring. `C:\DiHomeClinic`, uning `data\clinic-live.sqlite` fayli, admin hisobingizni tanlang. **Kamerani ham o‘rnatish**ni yoqib RTSP va qurilma login/parolini kiriting. DiHome ishlayotgan bo‘lsin. O‘rnatuvchi zaxira oladi, Agent DVR’ni o‘rnatib receptionni qo‘shadi va polling’ni yoqadi.

Agent oynasida biznes litsenziya, Internal AI modeli, `person` alertlari, reception hududi va video saqlash limitini yakunlang. Bir odam bilan sinang: Agent’da person alert → DiHome Kamera nazoratida event → vaqt bo‘yicha video. EXE’ning tugashi AI aniqligi to‘liq tekshirildi degani emas. Windows Sleep’ni o‘chiring va restartdan keyin tekshiring.

## Narx va cheklov

Chek formatining o‘zi uchun alohida printer/API obunasi yo‘q. Agent DVR klinikada biznes foydalanishi uchun pullik: 2026-12-26 tekshiruvda **Basic $7.95/oy**, **Standard $14.95/oy**. Hozirgi person hodisalari uchun Basic’dan boshlash mumkin; odam sanash/heatmap Standard’da. Xariddan oldin [rasmiy narx](https://www.ispyconnect.com/buy)ni tekshiring. Obunani egasi o‘zi faollashtiradi; installer xarid qilmaydi. Oddiy lokal aniqlash uchun OpenAI/Gemini API shart emas.

Kamera yoki printer bu muhitda fizik ulanmagan. Kod, sintaksis, yangi papkaga tayyorlash va mavjud fayllarni saqlash testlari bor; haqiqiy USB/LAN drayveri, video oqimi, litsenziya/model va startup joyida sinovdan o‘tadi. Tizim o‘g‘rilik isbotini avtomatik chiqarmaydi. Agent polling eski 100 alert bilan cheklangan, uzilish davridagi yo‘qolgan hodisalarni to‘liq qayta tiklamaydi.
