using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
[assembly: AssemblyVersion("0.13.0.0")]
[assembly: AssemblyFileVersion("0.13.0.0")]
[assembly: AssemblyProduct("DiHome AI Cash Monitor")]
class Setup : Form {
 TextBox caddyConfig=new TextBox(),clinicUrl=new TextBox(),folder=new TextBox(),database=new TextBox(),owner=new TextBox(),password=new TextBox(),rtsp=new TextBox(),cameraUser=new TextBox(),cameraPassword=new TextBox(),log=new TextBox(),cameraId=new TextBox();
 Button install=new Button(); CheckBox consent=new CheckBox(),camera=new CheckBox(),freshMode=new CheckBox(),clearPatients=new CheckBox(),existingCamera=new CheckBox(),cashCamera=new CheckBox(),localAI=new CheckBox(); bool running;
 Setup(){
  Text="DiHome AI Cash Monitor Setup 0.13.0";Width=840;Height=960;MinimumSize=new Size(760,900);StartPosition=FormStartPosition.CenterScreen;Font=new Font("Segoe UI",10);
  var grid=new TableLayoutPanel{Dock=DockStyle.Top,ColumnCount=3,AutoSize=true,Padding=new Padding(20)};grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,180));grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,90));Controls.Add(grid);
  Add(grid,"Eski DiHome papkasi",folder);var browse=new Button{Text="Tanlash",Dock=DockStyle.Fill};grid.Controls.Add(browse,2,0);browse.Click+=delegate{using(var d=new FolderBrowserDialog()){if(d.ShowDialog()==DialogResult.OK){folder.Text=d.SelectedPath;var files=Directory.Exists(Path.Combine(d.SelectedPath,"data"))?Directory.GetFiles(Path.Combine(d.SelectedPath,"data"),"*live*.sqlite"):new string[0];if(files.Length==1)database.Text=files[0];}}};
  Add(grid,"Asl ishchi baza",database);var file=new Button{Text="Tanlash",Dock=DockStyle.Fill};grid.Controls.Add(file,2,1);file.Click+=delegate{using(var d=new OpenFileDialog{Filter="SQLite|*.sqlite"}){if(d.ShowDialog()==DialogResult.OK)database.Text=d.FileName;}};
  owner.Text="owner";Add(grid,"Owner login",owner);password.UseSystemPasswordChar=true;Add(grid,"Owner paroli",password);
  rtsp.UseSystemPasswordChar=true;Add(grid,"Reception RTSP URL",rtsp);Add(grid,"Kamera login",cameraUser);cameraPassword.UseSystemPasswordChar=true;Add(grid,"Kamera paroli",cameraPassword);
  clinicUrl.Text="http://127.0.0.1:5081";Add(grid,"DiHome manzili",clinicUrl);
  caddyConfig.Text=@"C:\Caddy\Caddyfile";Add(grid,"Mavjud Caddyfile",caddyConfig);
  if(File.Exists(caddyConfig.Text)){var address=Regex.Match(File.ReadAllText(caddyConfig.Text),@"https://[a-zA-Z0-9.:-]+");if(address.Success)clinicUrl.Text=address.Value;}
  // A stale IP in the original Caddyfile must not become the new install target.
  try{Uri prior;IPAddress priorIP;if(Uri.TryCreate(clinicUrl.Text,UriKind.Absolute,out prior)&&IPAddress.TryParse(prior.Host,out priorIP)){
   var active=new List<string>();foreach(var adapter in NetworkInterface.GetAllNetworkInterfaces())if(adapter.OperationalStatus==OperationalStatus.Up&&adapter.GetIPProperties().GatewayAddresses.Count>0)foreach(var ip in adapter.GetIPProperties().UnicastAddresses)if(ip.Address.AddressFamily==AddressFamily.InterNetwork)active.Add(ip.Address.ToString());
   if(!active.Contains(prior.Host)&&active.Count==1)clinicUrl.Text="https://"+active[0];
  }}catch{}
  cameraId.Text="1";Add(grid,"Mavjud Agent kamera ID",cameraId);
  camera.Text="Kamerani ham o'rnatish / ulash";camera.Checked=false;camera.AutoSize=true;grid.Controls.Add(camera,0,10);grid.SetColumnSpan(camera,3);
  existingCamera.Text="Mavjud Agent kamerasini ulash (kamera qayta yaratilmaydi)";existingCamera.AutoSize=true;grid.Controls.Add(existingCamera,0,11);grid.SetColumnSpan(existingCamera,3);
  consent.AutoSize=true;consent.MaximumSize=new Size(720,0);grid.Controls.Add(consent,0,12);grid.SetColumnSpan(consent,3);
  var note=new Label{AutoSize=true,MaximumSize=new Size(720,0),Padding=new Padding(0,10,0,10)};grid.Controls.Add(note,0,13);grid.SetColumnSpan(note,3);
  Action cameraState=()=>{rtsp.Enabled=camera.Checked&&!existingCamera.Checked;cameraUser.Enabled=cameraPassword.Enabled=camera.Checked&&(!existingCamera.Checked||cashCamera.Checked);existingCamera.Enabled=camera.Checked;cameraId.Enabled=camera.Checked&&existingCamera.Checked;note.Text=!camera.Checked?"CRM va 80 mm chek mustaqil yangilanadi. RTSP, kamera hisobi va Agent DVR talab qilinmaydi.":existingCamera.Checked?"Agent DVR oldindan ishlab tursin. Faqat mavjud kamera ID ulanadi; RTSP, AI va yozuv sozlamalari o'zgarmaydi. Person alerti joyida sinovdan o'tkaziladi.":"Yangi kamera uchun RTSP talab qilinadi. Agent litsenziya/model/hudud joyida tekshiriladi.";consent.Text=camera.Checked&&!existingCamera.Checked?"DiHome zaxira/yangilash, Node.js, Agent DVR va startup sozlashga roziman. Agent litsenziyasi alohida.":"DiHome zaxira/yangilash, Node.js, startup va tanlangan mavjud kamera integratsiyasini sozlashga roziman.";};camera.CheckedChanged+=delegate{cameraState();};existingCamera.CheckedChanged+=delegate{cameraState();};cameraState();
  install.Text="O'rnatish va ulash";install.AutoSize=true;install.Padding=new Padding(15,6,15,6);grid.Controls.Add(install,1,14);install.Click+=Run;
  log.Multiline=true;log.ReadOnly=true;log.ScrollBars=ScrollBars.Vertical;log.Dock=DockStyle.Fill;log.BackColor=Color.White;Controls.Add(log);log.BringToFront();grid.BringToFront();
  freshMode.Text="YANGI ornatish (bosh baza), Xprinter Q80A / 80 mm";freshMode.Checked=false;freshMode.AutoSize=true;freshMode.Dock=DockStyle.Top;Controls.Add(freshMode);freshMode.BringToFront();folder.Text=@"C:\DiHomeClinic";owner.Text="owner";owner.ReadOnly=false;database.Enabled=true;freshMode.CheckedChanged+=delegate{owner.ReadOnly=freshMode.Checked;owner.Text=freshMode.Checked?"admin":"owner";database.Enabled=!freshMode.Checked;};
  freshMode.Visible=false;freshMode.Checked=false;clearPatients.Text="Test bemorlar va ularning yozuvlarini tozalash (katalog saqlanadi, backup olinadi)";clearPatients.Checked=false;clearPatients.AutoSize=true;clearPatients.Dock=DockStyle.Top;Controls.Add(clearPatients);clearPatients.BringToFront();
  cashCamera.Text="Kassa D24 ni avtomatik qoshish (.155 registrator orqali)";cashCamera.AutoSize=true;cashCamera.Dock=DockStyle.Top;Controls.Add(cashCamera);cashCamera.BringToFront();cashCamera.CheckedChanged+=delegate{cameraState();};
  localAI.Text="Mahalliy pul/karta AI modelini o'rnatish (6 GB yuklash, kamida 16 GB RAM)";localAI.Checked=true;localAI.AutoSize=true;localAI.Dock=DockStyle.Top;Controls.Add(localAI);localAI.BringToFront();
  owner.Text="admin";camera.Checked=true;existingCamera.Checked=true;
  string savedState=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),"DiHomeLauncher","state.json");
  if(File.Exists(savedState)){try{var saved=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(File.ReadAllText(savedState));folder.Text=(string)saved["clinic"];clinicUrl.Text=(string)saved["url"];string envPath=Path.Combine(folder.Text,".env");if(File.Exists(envPath)){var match=Regex.Match(File.ReadAllText(envPath),@"(?m)^CLINIC_DB_FILE=(.+)$");if(match.Success)database.Text=match.Groups[1].Value.Trim().Trim('"');}}catch{}}
  FormClosing+=delegate(object sender,FormClosingEventArgs e){if(running){e.Cancel=true;MessageBox.Show("O'rnatish tugashini kuting.");}};
 }
 void Add(TableLayoutPanel g,string title,TextBox input){int row=g.RowCount++;input.Dock=DockStyle.Fill;input.Margin=new Padding(4,6,4,6);g.Controls.Add(new Label{Text=title,AutoSize=true,Anchor=AnchorStyles.Left},0,row);g.Controls.Add(input,1,row);}
 void Append(string s){if(s!=null&&!IsDisposed)BeginInvoke((Action)(()=>log.AppendText(s+Environment.NewLine)));}
 string ValidateInputs(){
  if(string.IsNullOrWhiteSpace(folder.Text)||!Directory.Exists(folder.Text))return "Eski DiHome papkasini to'g'ri tanlang.";
  if(!File.Exists(database.Text))return "Asl ishchi SQLite baza faylini tanlang.";
  if(string.IsNullOrWhiteSpace(owner.Text))return "Owner loginini kiriting.";
  if(password.Text.Length==0)return "Owner parolini kiriting.";
  if(!consent.Checked)return "Zaxira olish va yangilash roziligini belgilang.";
  Uri url;if(!Uri.TryCreate(clinicUrl.Text,UriKind.Absolute,out url)||(url.Scheme!="http"&&url.Scheme!="https")||url.UserInfo!=""||url.AbsolutePath!="/"||url.Query!=""||url.Fragment!="")return "DiHome manzilini kiriting, masalan https://192.168.1.69";
  if(url.Scheme=="https"&&!File.Exists(caddyConfig.Text))return "HTTPS uchun mavjud Caddyfile faylini tanlang.";
  if(camera.Checked&&cashCamera.Checked&&(!existingCamera.Checked||string.IsNullOrWhiteSpace(cameraUser.Text)||cameraPassword.Text.Length==0))return "D24 uchun mavjud kamera rejimini yoqing va registrator login/parolini kiriting.";
  if(camera.Checked&&existingCamera.Checked&&!Regex.IsMatch(cameraId.Text.Trim(),@"^[1-9][0-9]{0,8}$"))return "Mavjud Agent kamera ID sini kiriting, masalan 1.";
  if(camera.Checked&&!existingCamera.Checked){Uri stream;if(!Uri.TryCreate(rtsp.Text.Trim(),UriKind.Absolute,out stream)||(stream.Scheme!="rtsp"&&stream.Scheme!="rtsps")||string.IsNullOrWhiteSpace(stream.Host))return "Kamera yoqilgan: haqiqiy rtsp:// yoki rtsps:// video manzilini kiriting.";}
  return null;
 }
 Dictionary<string,string> CreateJob(){
  return new Dictionary<string,string>{{"install_local_ai",localAI.Checked?"1":"0"},{"add_cash_camera",camera.Checked&&cashCamera.Checked?"1":"0"},{"enable_camera",camera.Checked?"1":"0"},{"use_existing_camera",camera.Checked&&existingCamera.Checked?"1":"0"},{"existing_camera_id",cameraId.Text.Trim()},{"clinic_path",folder.Text},{"database_path",database.Text},{"owner",owner.Text.Trim()},{"owner_password",password.Text},{"rtsp",camera.Checked&&!existingCamera.Checked?rtsp.Text.Trim():""},{"camera_user",camera.Checked&&(!existingCamera.Checked||cashCamera.Checked)?cameraUser.Text:""},{"camera_password",camera.Checked&&(!existingCamera.Checked||cashCamera.Checked)?cameraPassword.Text:""},{"clinic_url",clinicUrl.Text.Trim()},{"new_install","0"},{"caddy_config",caddyConfig.Text},{"launcher_exe",Application.ExecutablePath},{"clear_patients",clearPatients.Checked?"1":"0"}};
 }
 void Run(object sender,EventArgs e){
  var validation=ValidateInputs();if(validation!=null){MessageBox.Show(validation);return;}
  try{
   string stage=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),"DiHomeSetup",Guid.NewGuid().ToString("N"));Directory.CreateDirectory(stage);
   var permission=new ProcessStartInfo("icacls.exe","\""+stage+"\" /inheritance:r /grant:r *S-1-5-18:(OI)(CI)F *S-1-5-32-544:(OI)(CI)F"){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true};using(var acl=Process.Start(permission)){acl.StandardOutput.ReadToEnd();acl.WaitForExit();if(acl.ExitCode!=0)throw new Exception("Folder protection failed");}
   string zip=Path.Combine(stage,"payload.zip");using(var resource=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))using(var output=File.Create(zip)){resource.CopyTo(output);}ZipFile.ExtractToDirectory(zip,Path.Combine(stage,"app"));
   var data=CreateJob();bool cameraRequested=data["enable_camera"]=="1";
   string job=Path.Combine(stage,"job.json");File.WriteAllText(job,new JavaScriptSerializer().Serialize(data));password.Clear();cameraPassword.Clear();rtsp.Clear();
   var info=new ProcessStartInfo(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"WindowsPowerShell\\v1.0\\powershell.exe"),"-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \""+Path.Combine(stage,"app","installer","Install-All.ps1")+"\" -JobFile \""+job+"\""){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true};
   var process=new Process{StartInfo=info,EnableRaisingEvents=true};process.OutputDataReceived+=(s,a)=>Append(a.Data);process.ErrorDataReceived+=(s,a)=>{if(a.Data!=null)Append("Bosqich xatosi. Oynadagi oxirgi yo'riqnomani tekshiring.");};process.Exited+=delegate{int code=process.ExitCode;try{File.Delete(job);}catch{};BeginInvoke((Action)(()=>{running=false;install.Enabled=true;log.AppendText(code==0?(cameraRequested?"\r\nCRM AI paneli yangilandi. Model holatini tekshiring, kamera hududini tanlang va haqiqiy video sinovini bajaring.":"\r\nCRM va 80 mm chek yangilandi. Kamera/Agent DVR o'rnatilmadi. Kassirda sinov chekini chiqaring."):"\r\nSozlash tugamadi. Yuqoridagi bosqichni tekshirib qayta urinishingiz mumkin." );}));};
   running=true;install.Enabled=false;process.Start();process.BeginOutputReadLine();process.BeginErrorReadLine();
  }catch(Exception ex){running=false;install.Enabled=true;MessageBox.Show("Setup ishga tushmadi: "+ex.Message);}
 }
 [STAThread] static void Main(string[] args){
  Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
  string state=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),"DiHomeLauncher","state.json");
  if(File.Exists(state)&&Array.IndexOf(args,"/setup")<0&&LauncherIsCurrent(state)){
   try{var saved=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(File.ReadAllText(state));string root=(string)saved["clinic"];
    var start=new ProcessStartInfo(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"WindowsPowerShell\\v1.0\\powershell.exe"),"-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \""+Path.Combine(root,"scripts","Start-Installed.ps1")+"\" -StateFile \""+state+"\""){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true};
    using(var p=Process.Start(start)){p.StandardOutput.ReadToEnd();string error=p.StandardError.ReadToEnd();p.WaitForExit();if(p.ExitCode!=0)MessageBox.Show("DiHome ishga tushmadi. Server Wi-Fi/IP, DHCP reservation va startup tasksni tekshiring. Sozlash oynasi uchun EXE ni /setup bilan oching.\n"+error);}
   }catch(Exception ex){MessageBox.Show("Ishga tushirish xatosi: "+ex.Message);}return;
  }
  Application.Run(new Setup());
 }
 static bool LauncherIsCurrent(string state){try{var saved=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(File.ReadAllText(state));return saved.ContainsKey("version")&&(string)saved["version"]=="0.13.0";}catch{return false;}}
}
