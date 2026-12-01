param([string]$OutDir)
# Usage (Windows PowerShell, from the project folder):  powershell -File tools/render-heart-images.ps1 -OutDir specialties/assets/images
# Writes og-cardiology.jpg (1200x630 share image), heart-diagram.jpg (1200x900 labelled diagram) and hero-heart.png (720x720 transparent, hero visual).
# Renders the site's particle heart (same geometry as specialty.js) into a share image and a labelled diagram.
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Drawing2D; using System.Drawing.Imaging; using System.Drawing.Text; using System.Collections.Generic; using System.Linq;
public static class HeartArt {
  static ulong seed=11;
  static double Rnd(){ seed=(seed*16807UL)%2147483647UL; return seed/2147483647.0; }
  static double Gs(){double u=0;for(int i=0;i<4;i++)u+=Rnd();return (u-2)*.87;}
  static double HF(double x,double y,double z){double a=x*x+2.25*z*z+y*y-1;return a*a*a-x*x*y*y*y-.1125*z*z*y*y*y;}
  static double HR(double[] d){double r=0;while(r<2&&HF(d[0]*r,d[1]*r,d[2]*r)<0)r+=.03;double lo=Math.Max(0,r-.03),hi=r;for(int k=0;k<14;k++){double m=(lo+hi)/2;if(HF(d[0]*m,d[1]*m,d[2]*m)<0)lo=m;else hi=m;}return lo;}
  const double HS=.84,HT=-.32;
  static double[] HX(double[] p){double c=Math.Cos(HT),s=Math.Sin(HT);double x=p[0]*HS,y=p[1]*HS-.08,z=p[2]*HS;return new[]{x*c-y*s,x*s+y*c,z};}
  static double[] Dir(double th,double ph){return new[]{Math.Sin(ph)*Math.Cos(th),Math.Cos(ph),Math.Sin(ph)*Math.Sin(th)};}
  static double[] OnH(double th,double ph,double o){var d=Dir(th,ph);double r=HR(d)*o;return HX(new[]{d[0]*r,d[1]*r,d[2]*r});}
  static double[] Sph(){double y=Rnd()*2-1,r=Math.Sqrt(1-y*y),a=Rnd()*Math.PI*2;return new[]{Math.Cos(a)*r,y,Math.Sin(a)*r};}
  static double[] AO(double s){ if(s<.45) return new[]{.12,.72+s*1.1,-.05}; double a=(s-.45)/.55*Math.PI; return new[]{.12-.21*(1-Math.Cos(a)),1.2+Math.Sin(a)*.22,-.05-.09*(1-Math.Cos(a))};}
  static double[] J(double[] p,double j){return new[]{p[0]+Gs()*j,p[1]+Gs()*j,p[2]+Gs()*j};}
  static double[] Heart(){
    double t=Rnd(); double[] p; int tag=0; double TAU=Math.PI*2;
    if(t<.16){var d=Sph();double r=HR(d)*(1+Gs()*.008);p=HX(new[]{d[0]*r,d[1]*r,d[2]*r});tag=Rnd()<.15?4:0;}
    else if(t<.6){bool lat=Rnd()<.55;double th=lat?Rnd()*TAU:Math.Floor(Rnd()*10)/10*TAU;double ph=lat?(Math.Floor(Rnd()*7)+.5)/7*Math.PI:.06+Rnd()*(Math.PI-.12);p=J(OnH(th,ph,1.004),.004);tag=Rnd()<.25?4:0;}
    else if(t<.66){var d=Sph();double r=HR(d)*Math.Pow(Rnd(),1.0/3)*.92;p=HX(new[]{d[0]*r,d[1]*r,d[2]*r});tag=4;}
    else if(t<.8){int b=(int)Math.Floor(Rnd()*4);double s=Rnd();double[][] B={new[]{.55,.9,1.1,.5},new[]{-.2,.95,-.9,.55},new[]{1.35,.95,.4,1.3},new[]{-1.1,1,-.4,1.2}};var q=B[b];p=J(OnH(q[0]+q[2]*s+.08*Math.Sin(s*9+b),q[1]+q[3]*s,1.015),.006);tag=2;}
    else if(t<.9){double s=Math.Pow(Rnd(),.8);var c=AO(s);var d=Sph();double r=.13*(1-s*.25);var w=new[]{c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r};p=HX(new[]{w[0]/HS,w[1]/HS,w[2]/HS});tag=Rnd()<.3?4:0;}
    else if(t<.93){int k=(int)Math.Floor(Rnd()*3);double s=Rnd();var c=AO(.58+k*.13);p=HX(new[]{c[0]/HS+Gs()*.01,(c[1]+.06+s*.3)/HS+Gs()*.01,c[2]/HS+Gs()*.01});tag=0;}
    else if(t<.96){double s=Rnd();p=J(OnH(.5+s*.6,.42+s*1.6,1.02),.006);tag=1;}
    else{var d=Sph();double r=1.25+Rnd()*.5;p=new[]{d[0]*r,d[1]*r*.9,d[2]*r*.6};tag=Rnd()<.6?3:0;}
    return new[]{p[0],p[1]+.04,p[2],tag};
  }
  const double RY=.38,RX=.12;
  static double[] View(double[] p){double c=Math.Cos(RY),s=Math.Sin(RY);double x=c*p[0]+s*p[2],z=-s*p[0]+c*p[2],y=p[1];double c2=Math.Cos(RX),s2=Math.Sin(RX);double y2=c2*y-s2*z,z2=s2*y+c2*z;return new[]{x,y2,z2};}
  static PointF Proj(double[] v,double cx,double cy,double u){double z=3.4/(3.4-v[2]);return new PointF((float)(cx+v[0]*z*u),(float)(cy-v[1]*z*u));}
  static double[] Mix(double[] a,double[] b,double t){return new[]{a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t};}
  static double[] Col(int g,double ry,double rw){
    if(g==0){double[] c1={.12,.25,.56},c2={0,.4,.66},c3={.09,.62,.88};var c=ry<.5?Mix(c1,c2,ry*2):Mix(c2,c3,(ry-.5)*2);return rw>.955?Mix(new[]{.96,.48,.13},new[]{1,.66,.3},ry):c;}
    if(g==1)return Mix(new[]{.93,.42,.08},new[]{1,.62,.25},ry);
    if(g==2)return Mix(new[]{0,.62,.68},new[]{.05,.72,.85},ry);
    if(g==3)return Mix(new[]{.1,.55,.86},new[]{.2,.68,.92},ry);
    return Mix(new[]{.08,.2,.5},new[]{0,.33,.6},ry);
  }
  public static void DrawHeart(Graphics g,int n,double cx,double cy,double u,double px){
    seed=11; var pts=new List<double[]>();
    for(int i=0;i<n;i++){var h=Heart();var r=new[]{Math.Pow(Rnd(),2.2),Rnd(),Rnd(),Rnd()};var v=View(h);pts.Add(new[]{v[0],v[1],v[2],h[3],r[0],r[1],r[2],r[3]});}
    foreach(var q in pts.OrderBy(q=>q[2])){
      int tag=(int)q[3];double rx=q[4],ry=q[5],rw=q[7];double z=3.4/(3.4-q[2]);
      bool bub=tag==3||(tag==0&&rx>.93);bool hot=tag==1;
      double a=(.5+.45*(1-rx))*Math.Max(.3,Math.Min(1,z*1.1-.25))*(1.3+(hot?.25:0));a=Math.Min(1,a)*.92;
      double size=px*(bub?(2.3+rx*1.6):(.75+rx*1.4))*z*1.3;
      var c=Col(tag,ry,rw);var col=Color.FromArgb((int)(a*255),(int)(c[0]*255),(int)(c[1]*255),(int)(c[2]*255));
      var p=Proj(new[]{q[0],q[1],q[2]},cx,cy,u);float s=(float)size;
      if(bub){using(var pen=new Pen(Color.FromArgb((int)(a*200),col),Math.Max(1f,s*.16f)))g.DrawEllipse(pen,p.X-s/2,p.Y-s/2,s,s);}
      else{using(var br=new SolidBrush(col))g.FillEllipse(br,p.X-s/2,p.Y-s/2,s,s);}
    }
  }
  static Font F(string fam,float sz,FontStyle st){try{var f=new Font(fam,sz,st,GraphicsUnit.Pixel);if(f.Name==fam)return f;}catch{}return new Font("Segoe UI",sz,st,GraphicsUnit.Pixel);}
  static void Setup(Graphics g){g.SmoothingMode=SmoothingMode.AntiAlias;g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.CompositingQuality=CompositingQuality.HighQuality;}
  static void Glow(Graphics g,RectangleF r,Color inner){using(var path=new GraphicsPath()){path.AddEllipse(r);using(var pb=new PathGradientBrush(path)){pb.CenterColor=inner;pb.SurroundColors=new[]{Color.FromArgb(0,255,255,255)};g.FillEllipse(pb,r);}}}
  static GraphicsPath Round(RectangleF r,float rad){var p=new GraphicsPath();float d=rad*2;p.AddArc(r.X,r.Y,d,d,180,90);p.AddArc(r.Right-d,r.Y,d,d,270,90);p.AddArc(r.Right-d,r.Bottom-d,d,d,0,90);p.AddArc(r.X,r.Bottom-d,d,d,90,90);p.CloseFigure();return p;}
  static void SaveJpg(Bitmap b,string path,long q){var enc=ImageCodecInfo.GetImageEncoders().First(e=>e.MimeType=="image/jpeg");var ps=new EncoderParameters(1);ps.Param[0]=new EncoderParameter(System.Drawing.Imaging.Encoder.Quality,q);b.Save(path,enc,ps);}
  public static void Share(string path){
    int W=1200,H=630;using(var b=new Bitmap(W,H)){using(var g=Graphics.FromImage(b)){Setup(g);g.Clear(Color.White);
      Glow(g,new RectangleF(560,-120,760,820),Color.FromArgb(255,228,243,252));
      DrawHeart(g,9000,935,350,188,1.9);
      var blue=Color.FromArgb(0,96,152);var navy=Color.FromArgb(31,63,143);var muted=Color.FromArgb(74,92,112);var teal=Color.FromArgb(0,166,181);
      using(var br=new SolidBrush(teal))g.DrawString("YAS CLINIC KHALIFA CITY  "+((char)183)+"  ABU DHABI",F("Segoe UI Semibold",22,FontStyle.Regular),br,72,92);
      using(var br=new SolidBrush(blue))g.DrawString("CARDIOLOGY",F("Segoe UI Black",92,FontStyle.Regular),br,64,150);
      using(var br=new SolidBrush(navy))g.DrawString("Expert heart care in Abu Dhabi",F("Segoe UI Semibold",40,FontStyle.Regular),br,70,282);
      using(var br=new SolidBrush(muted))g.DrawString("Consultant cardiologists "+((char)183)+" ECG and echo on site\nJCI-accredited hospital",F("Segoe UI",26,FontStyle.Regular),br,72,352);
      var pill=new RectangleF(72,468,330,64);using(var gp=Round(pill,32))using(var br=new SolidBrush(blue))g.FillPath(br,gp);
      using(var br=new SolidBrush(Color.White)){var f=F("Segoe UI Semibold",27,FontStyle.Regular);var sf=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center};g.DrawString("Book: call 800 140",f,br,pill,sf);}
      using(var br=new SolidBrush(Color.FromArgb(244,123,32)))g.FillRectangle(br,72,600,120,6);
    } SaveJpg(b,path,90);}
  }
  static void Label(Graphics g,PointF anchor,PointF at,string text,bool right){
    var f=F("Segoe UI Semibold",26,FontStyle.Regular);var sz=g.MeasureString(text,f);
    var box=new RectangleF(right?at.X:at.X-sz.Width-28,at.Y-sz.Height/2-8,sz.Width+28,sz.Height+16);
    var edge=new PointF(right?box.X:box.Right,at.Y);
    using(var pen=new Pen(Color.FromArgb(150,74,92,112),2f))g.DrawLine(pen,anchor,edge);
    using(var br=new SolidBrush(Color.FromArgb(244,123,32)))g.FillEllipse(br,anchor.X-7,anchor.Y-7,14,14);
    using(var br=new SolidBrush(Color.White))g.FillEllipse(br,anchor.X-3,anchor.Y-3,6,6);
    using(var gp=Round(box,box.Height/2)){using(var br=new SolidBrush(Color.FromArgb(240,255,255,255)))g.FillPath(br,gp);using(var pen=new Pen(Color.FromArgb(213,231,242),2f))g.DrawPath(pen,gp);}
    using(var br=new SolidBrush(Color.FromArgb(0,96,152)))g.DrawString(text,f,br,box.X+14,box.Y+8);
  }
  public static void Diagram(string path){
    int W=1200,H=900;double cx=600,cy=470,u=270;using(var b=new Bitmap(W,H)){using(var g=Graphics.FromImage(b)){Setup(g);
      using(var lg=new LinearGradientBrush(new Rectangle(0,0,W,H),Color.FromArgb(246,251,254),Color.FromArgb(226,241,250),90f))g.FillRectangle(lg,0,0,W,H);
      Glow(g,new RectangleF(160,40,880,860),Color.FromArgb(255,255,255,255));
      DrawHeart(g,14000,cx,cy,u,2.3);
      Func<double[],PointF> P=p=>Proj(View(new[]{p[0],p[1]+.04,p[2]}),cx,cy,u);
      var ao=AO(.62);var aoP=P(HX(new[]{ao[0]/HS,ao[1]/HS,ao[2]/HS}));
      double s=.55;var cor=P(OnH(.55+1.1*s+.08*Math.Sin(s*9),.9+.5*s,1.015));
      var mus=P(OnH(Math.PI*.78,1.95,1.0));
      double s2=.55;var con=P(OnH(.5+s2*.6,.42+s2*1.6,1.02));
      Label(g,aoP,new PointF(aoP.X+150,aoP.Y-40),"Aorta",true);
      Label(g,cor,new PointF(cor.X+170,cor.Y-80),"Coronary arteries",true);
      Label(g,mus,new PointF(mus.X-120,mus.Y+60),"Heart muscle",false);
      Label(g,con,new PointF(con.X+95,con.Y+100),"Electrical conduction",true);
    } SaveJpg(b,path,88);}
  }
  public static void Hero(string path){
    int W=720,H=720;using(var b=new Bitmap(W,H,PixelFormat.Format32bppArgb)){using(var g=Graphics.FromImage(b)){Setup(g);g.Clear(Color.Transparent);
      DrawHeart(g,9500,360,376,200,2.0);
    } b.Save(path,ImageFormat.Png);}
  }
}
'@
[HeartArt]::Share((Join-Path $OutDir 'og-cardiology.jpg'))
[HeartArt]::Diagram((Join-Path $OutDir 'heart-diagram.jpg'))
[HeartArt]::Hero((Join-Path $OutDir 'hero-heart.png'))
Get-ChildItem $OutDir | Select-Object Name,Length
