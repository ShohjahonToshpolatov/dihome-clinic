using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Collections.Generic;
class Setup : Form {
 TextBox clinicUrl=new TextBox(),folder=new TextBox(),database=new TextBox(),owner=new TextBox(),password=new TextBox(),rtsp=new TextBox(),cameraUser=new TextBox(),cameraPassword=new TextBox(),log=new TextBox();
 Button install=new Button(); CheckBox consent=new CheckBox(),camera=new CheckBox(),freshMode=new CheckBox(); bool running;
 Setup(){
  Text="DiHome Printer + Camera Setup 0.9";Width=840;Height=760;MinimumSize=new Size(760,700);StartPosition=FormStartPosition.CenterScreen;Font=new Font("Segoe UI",10);
  var grid=new TableLayoutPanel{Dock=DockStyle.Top,ColumnCount=3,AutoSize=true,Padding=new Padding(20)};grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,180));grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,90));Controls.Add(grid);
  Add(grid,"Eski DiHome papkasi",folder);var browse=new Button{Text="Tanlash",Dock=DockStyle.Fill};grid.Controls.Add(browse,2,0);browse.Click+=delegate{using(var d=new FolderBrowserDialog()){if(d.ShowDialog()==DialogResult.OK){folder.Text=d.SelectedPath;var files=Directory.Exists(Path.Combine(d.SelectedPath,"data"))?Directory.GetFiles(Path.Combine(d.SelectedPath,"data"),"*live*.sqlite"):new string[0];if(files.Length==1)database.Text=files[0];}}};
  Add(grid,"Asl ishchi baza",database);var file=new Button{Text="Tanlash",Dock=DockStyle.Fill};grid.Controls.Add(file,2,1);file.Click+=delegate{using(var d=new OpenFileDialog{Filter="SQLite|*.sqlite"}){if(d.ShowDialog()==DialogResult.OK)database.Text=d.FileName;}};
  owner.Text="owner";Add(grid,"Owner login",owner);password.UseSystemPasswordChar=true;Add(grid,"Owner paroli",password);
  rtsp.UseSystemPasswordChar=true;Add(grid,"Reception RTSP URL",rtsp);Add(grid,"Kamera login",cameraUser);cameraPassword.UseSystemPasswordChar=true;Add(grid,"Kamera paroli",cameraPassword);
  clinicUrl.Text="http://127.0.0.1:5081";Add(grid,"DiHome manzili",clinicUrl);
  camera.Text="Kamerani ham o'rnatish / ulash";camera.Checked=false;camera.AutoSize=true;grid.Controls.Add(camera,0,8);grid.SetColumnSpan(camera,3);
  consent.Text="Node.js va Agent DVR rasmiy o'rnatuvchilarini yuklash/o'rnatish, DiHome zaxira va yangilash, startup task yaratishga roziman. Agent litsenziyasi alohida.";consent.AutoSize=true;consent.MaximumSize=new Size(720,0);grid.Controls.Add(consent,0,9);grid.SetColumnSpan(consent,3);
  var note=new Label{Text="DiHome production hozir ishlayotgan bo'lsin (5081 port). Birinchi sozlash uchun internet va haqiqiy kamera RTSP manzili kerak. AI litsenziya/model/hudud yakunda tekshiriladi.",AutoSize=true,MaximumSize=new Size(720,0),Padding=new Padding(0,10,0,10)};grid.Controls.Add(note,0,10);grid.SetColumnSpan(note,3);
  install.Text="O'rnatish va ulash";install.AutoSize=true;install.Padding=new Padding(15,6,15,6);grid.Controls.Add(install,1,11);install.Click+=Run;
  log.Multiline=true;log.ReadOnly=true;log.ScrollBars=ScrollBars.Vertical;log.Dock=DockStyle.Fill;log.BackColor=Color.White;Controls.Add(log);log.BringToFront();grid.BringToFront();
  freshMode.Text="YANGI ornatish (bosh baza), Xprinter Q80A / 80 mm";freshMode.Checked=true;freshMode.AutoSize=true;freshMode.Dock=DockStyle.Top;Controls.Add(freshMode);freshMode.BringToFront();folder.Text=@"C:\DiHomeClinic";owner.Text="admin";owner.ReadOnly=true;database.Enabled=false;freshMode.CheckedChanged+=delegate{owner.ReadOnly=freshMode.Checked;owner.Text=freshMode.Checked?"admin":"owner";database.Enabled=!freshMode.Checked;};
  FormClosing+=delegate(object sender,FormClosingEventArgs e){if(running){e.Cancel=true;MessageBox.Show("O'rnatish tugashini kuting.");}};
 }
 void Add(TableLayoutPanel g,string title,TextBox input){int row=g.RowCount++;input.Dock=DockStyle.Fill;input.Margin=new Padding(4,6,4,6);g.Controls.Add(new Label{Text=title,AutoSize=true,Anchor=AnchorStyles.Left},0,row);g.Controls.Add(input,1,row);}
 void Append(string s){if(s!=null&&!IsDisposed)BeginInvoke((Action)(()=>log.AppendText(s+Environment.NewLine)));}
 void Run(object sender,EventArgs e){
  if(!consent.Checked||(!freshMode.Checked&&(!Directory.Exists(folder.Text)||!File.Exists(database.Text)))||string.IsNullOrWhiteSpace(folder.Text)||password.Text.Length==0||(camera.Checked&&!rtsp.Text.StartsWith("rtsp"))){MessageBox.Show("Papka, asl baza, parol, RTSP va rozilikni to'ldiring.");return;}
  try{
   string stage=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),"DiHomeSetup",Guid.NewGuid().ToString("N"));Directory.CreateDirectory(stage);
   var permission=new ProcessStartInfo("icacls.exe","\""+stage+"\" /inheritance:r /grant:r *S-1-5-18:(OI)(CI)F *S-1-5-32-544:(OI)(CI)F"){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true};using(var acl=Process.Start(permission)){acl.StandardOutput.ReadToEnd();acl.WaitForExit();if(acl.ExitCode!=0)throw new Exception("Folder protection failed");}
   string zip=Path.Combine(stage,"payload.zip");using(var resource=Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))using(var output=File.Create(zip)){resource.CopyTo(output);}ZipFile.ExtractToDirectory(zip,Path.Combine(stage,"app"));
   var data=new Dictionary<string,string>{{"enable_camera",camera.Checked?"1":"0"},{"clinic_path",folder.Text},{"database_path",database.Text},{"owner",owner.Text},{"owner_password",password.Text},{"rtsp",rtsp.Text},{"camera_user",cameraUser.Text},{"camera_password",cameraPassword.Text}};
   data["clinic_url"]=clinicUrl.Text;data["new_install"]=freshMode.Checked?"1":"0";
   string job=Path.Combine(stage,"job.json");File.WriteAllText(job,new JavaScriptSerializer().Serialize(data));password.Clear();cameraPassword.Clear();rtsp.Clear();
   var info=new ProcessStartInfo(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"WindowsPowerShell\\v1.0\\powershell.exe"),"-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \""+Path.Combine(stage,"app","installer","Install-All.ps1")+"\" -JobFile \""+job+"\""){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true};
   var process=new Process{StartInfo=info,EnableRaisingEvents=true};process.OutputDataReceived+=(s,a)=>Append(a.Data);process.ErrorDataReceived+=(s,a)=>{if(a.Data!=null)Append("Bosqich xatosi. Oynadagi oxirgi yo'riqnomani tekshiring.");};process.Exited+=delegate{int code=process.ExitCode;try{File.Delete(job);}catch{};BeginInvoke((Action)(()=>{running=false;install.Enabled=true;log.AppendText(code==0?"\r\nSozlash bajarildi. Ochilgan Agent oynasida litsenziya/model/joyida sinovni yakunlang.":"\r\nSozlash tugamadi. Yuqoridagi bosqichni tekshirib qayta urinishingiz mumkin." );}));};
   running=true;install.Enabled=false;process.Start();process.BeginOutputReadLine();process.BeginErrorReadLine();
  }catch(Exception ex){running=false;install.Enabled=true;MessageBox.Show("Setup ishga tushmadi: "+ex.Message);}
 }
 [STAThread] static void Main(){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new Setup());}
}
