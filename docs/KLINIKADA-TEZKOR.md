# Klinikada tezkor tartib

To‘liq va xatolar bo‘yicha yo‘riqnoma: [AGENT-DVR-WINDOWS.md](AGENT-DVR-WINDOWS.md).

1. **Eski DiHome’da zaxira oling.** Asl baza yo‘lini yozib oling.
2. Eski `.env` ga `CLINIC_DB_FILE=ASL-BAZA-YOLI` kiriting; production rejimini saqlang.
3. DiHome’ni to‘xtating. Yangi ZIP papkasida `scripts\Update-Clinic.ps1 -ClinicPath "ESKI-PAPKA"`ni PowerShell bilan bajaring. Eski `data` va `.env` o‘chirilmaydi.
4. Eski papkadan `Start-Clinic.cmd`ni oching. Owner kirishi va eski bemor/to‘lovlarni tekshiring.
5. Agent DVR Windows installer’ni o‘rnating; `localhost:8090`ni oching.
6. ONVIF/Wizard bilan receptionni ulang. Agent’dagi kamera **ID**sini yozing.
7. Video yozuv, disk limitlari va person AI modelini sozlang. Mavjud NVR ham yozayotganini tekshiring.
8. DiHome → **Kamera nazorati → Ulash va sozlash**: Agent manzili, ID, nom, 10 daqiqa → Saqlash → ulash kaliti.
9. Agent ishlaydigan PC’da **administrator PowerShell**: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Setup-Camera-Bridge.ps1`. URL, ID, Commands papkasi va kalitni kiriting.
10. Agent kamerasi → Actions: `AI: Object Found / person / reception zone → Execute Command / dihome-person`, timeout 60s. Yana `Source Disconnected → dihome-offline`, `Source Reconnected → dihome-online`.
11. `dihome-person.bat` bilan endpointni, keyin haqiqiy odam bilan kamerani sinang. Vaqt, dashboard, yozuv linki va Telegramni tekshiring. Bridge sinovini owner izohi bilan belgilang.
12. Sleep’ni o‘chiring. Agent xizmatining Automatic holati va DiHome startup’ini tekshiring. Kerak bo‘lsa `scripts\Install-Clinic-Autostart.ps1`ni administrator orqali bajaring. Restart sinovi qiling.

**Topshirish sharti:** eski ma’lumotlar bor; kamera/NVR yozadi; haqiqiy AI hodisasi DiHome’da chiqadi; Timeline videosi ochiladi; restartdan keyin ham ishlaydi.

Bridge holati: `C:\ProgramData\DiHomeCameraBridge\status.txt`. `delivered` yaxshi, `HTTP 401` kalit xatosi, `HTTP 400` ID/soat, `HTTP 0` server/tarmoq. Batafsil qo‘llanmada yechimlar bor.

Bu tizim tekshirish uchun hodisa chiqaradi. Odam soni, avtomatik bemor identifikatsiyasi yoki o‘g‘rilikni tasdiqlash funksiyasi emas. Hozir bitta reception kamerasi qo‘llanadi.
