param([string]$Pdf, [string]$OutDir)
# Traces the "Department Icon Set" PDF (one embedded 4x JPEG) into one vector SVG per department.
# Usage (Windows PowerShell, from the project folder):
#   powershell -File tools/trace-icons.ps1 -Pdf "<path>\Department Icon Set.pdf" -OutDir specialties/assets/icons
# Each icon's pixels are classified as navy / cyan / coral, every colour region's outline (with holes) is traced
# along pixel edges, simplified to straight lines (Douglas-Peucker), and written as filled paths (even-odd).
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.IO; using System.Text; using System.Drawing; using System.Collections.Generic; using System.Linq; using System.Globalization;
public static class Tracer {
  static CultureInfo IC = CultureInfo.InvariantCulture;
  public static Bitmap ExtractJpeg(string pdf){
    byte[] b = File.ReadAllBytes(pdf); string s = Encoding.ASCII.GetString(b);
    int i = s.IndexOf("/DCTDecode"); if(i<0) throw new Exception("no JPEG");
    int li = s.IndexOf("/Length", i); int le = li+7; while(s[le]==' ')le++; int le2=le; while(char.IsDigit(s[le2]))le2++;
    int len = int.Parse(s.Substring(le, le2-le));
    int st = s.IndexOf("stream", le2)+6; if(s[st]=='\r')st++; if(s[st]=='\n')st++;
    var ms = new MemoryStream(b, st, len); return new Bitmap(ms);
  }
  // palette: 0 none, 1 navy, 2 cyan, 3 coral
  public static string[] Hex = {"", "#222A44", "#05A7E0", "#FB9F70"};
  static int[][] Pal = { new[]{255,255,255}, new[]{34,42,68}, new[]{5,167,224}, new[]{251,159,112} };
  static int Classify(Color c){
    int best=0; double bd=1e18;
    for(int k=0;k<Pal.Length;k++){ double d=Math.Pow(c.R-Pal[k][0],2)*0.30+Math.Pow(c.G-Pal[k][1],2)*0.59+Math.Pow(c.B-Pal[k][2],2)*0.11; if(d<bd){bd=d;best=k;} }
    return best;
  }
  public static int[] Coral = new int[4];
  public static string TraceIcon(Bitmap img, int x0, int y0, int w, int h, out double[] bbox){
    int[,] cls = new int[w,h];
    for(int y=0;y<h;y++) for(int x=0;x<w;x++){ var c=img.GetPixel(x0+x,y0+y); int k=Classify(c); cls[x,y]=k; if(k==3){Coral[0]+=c.R;Coral[1]+=c.G;Coral[2]+=c.B;Coral[3]++;} }
    // drop isolated specks (JPEG noise)
    for(int y=1;y<h-1;y++) for(int x=1;x<w-1;x++){ int k=cls[x,y]; if(k==0)continue; int n=0; for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++) if(cls[x+dx,y+dy]==k)n++; if(n<=2)cls[x,y]=0; }
    var sb=new StringBuilder(); double bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;
    for(int k=1;k<=3;k++){
      var loops = Loops(cls,w,h,k); if(loops.Count==0) continue;
      var d=new StringBuilder();
      foreach(var lp in loops){
        var pts = Simplify(lp, 1.1); if(pts.Count<3) continue;
        double area=0; for(int i=0;i<pts.Count;i++){var a=pts[i];var c=pts[(i+1)%pts.Count];area+=a.X*c.Y-c.X*a.Y;} if(Math.Abs(area)<6) continue;
        d.Append("M"); for(int i=0;i<pts.Count;i++){ var p=pts[i]; double px=p.X/4.0, py=p.Y/4.0; if(i>0)d.Append("L"); d.Append(px.ToString("0.##",IC)).Append(" ").Append(py.ToString("0.##",IC));
          bx0=Math.Min(bx0,px);by0=Math.Min(by0,py);bx1=Math.Max(bx1,px);by1=Math.Max(by1,py);} d.Append("Z");
      }
      if(d.Length>0) sb.Append("<path fill=\""+Hex[k]+"\" fill-rule=\"evenodd\" d=\""+d+"\"/>");
    }
    bbox=new[]{bx0,by0,bx1,by1}; return sb.ToString();
  }
  struct E { public int ax,ay,bx,by; }
  static List<List<PointF>> Loops(int[,] cls,int w,int h,int k){
    Func<int,int,bool> on=(x,y)=> x>=0&&y>=0&&x<w&&y<h&&cls[x,y]==k;
    var outE=new Dictionary<long,List<int>>(); var es=new List<E>();
    Action<int,int,int,int> add=(ax,ay,bx,by)=>{ es.Add(new E{ax=ax,ay=ay,bx=bx,by=by}); long key=(long)ax*100000+ay; List<int> l; if(!outE.TryGetValue(key,out l)){l=new List<int>();outE[key]=l;} l.Add(es.Count-1); };
    for(int y=0;y<h;y++) for(int x=0;x<w;x++){ if(!on(x,y))continue;
      if(!on(x,y-1)) add(x,y,x+1,y); if(!on(x+1,y)) add(x+1,y,x+1,y+1); if(!on(x,y+1)) add(x+1,y+1,x,y+1); if(!on(x-1,y)) add(x,y+1,x,y); }
    var used=new bool[es.Count]; var loops=new List<List<PointF>>();
    for(int s=0;s<es.Count;s++){ if(used[s])continue; var lp=new List<PointF>(); int cur=s;
      while(true){ used[cur]=true; var e=es[cur]; lp.Add(new PointF(e.ax,e.ay)); long key=(long)e.bx*100000+e.by; List<int> nx; if(!outE.TryGetValue(key,out nx))break;
        int pick=-1; int dx=e.bx-e.ax, dy=e.by-e.ay;
        // at a saddle prefer turning right (keeps diagonal-touching pixels as separate shapes)
        foreach(int c in nx){ if(used[c])continue; var f=es[c]; int fx=f.bx-f.ax, fy=f.by-f.ay; int cross=dx*fy-dy*fx; if(pick<0||cross>0)pick=c; }
        if(pick<0)break; cur=pick; }
      if(lp.Count>=4) loops.Add(lp); }
    return loops;
  }
  static List<PointF> Simplify(List<PointF> pts,double tol){
    // closed polygon: split at the two farthest-apart points, DP each half
    int n=pts.Count; int a=0,b=0; double best=-1; for(int i=0;i<n;i+=Math.Max(1,n/64)) for(int j=0;j<n;j+=Math.Max(1,n/64)){ double d=Sq(pts[i],pts[j]); if(d>best){best=d;a=i;b=j;} }
    if(a>b){int t=a;a=b;b=t;}
    var h1=pts.GetRange(a,b-a+1); var h2=new List<PointF>(); h2.AddRange(pts.GetRange(b,n-b)); h2.AddRange(pts.GetRange(0,a+1));
    var r1=DP(h1,tol); var r2=DP(h2,tol); r1.RemoveAt(r1.Count-1); r2.RemoveAt(r2.Count-1); r1.AddRange(r2); return r1;
  }
  static double Sq(PointF p,PointF q){return (p.X-q.X)*(p.X-q.X)+(p.Y-q.Y)*(p.Y-q.Y);}
  static List<PointF> DP(List<PointF> p,double tol){
    if(p.Count<3) return new List<PointF>(p);
    var a=p[0]; var b=p[p.Count-1]; double dx=b.X-a.X, dy=b.Y-a.Y, L=Math.Sqrt(dx*dx+dy*dy); int idx=-1; double md=-1;
    for(int i=1;i<p.Count-1;i++){ double d= L<1e-9? Math.Sqrt(Sq(p[i],a)) : Math.Abs(dy*p[i].X-dx*p[i].Y+b.X*a.Y-b.Y*a.X)/L; if(d>md){md=d;idx=i;} }
    if(md<=tol) return new List<PointF>{a,b};
    var l=DP(p.GetRange(0,idx+1),tol); var r=DP(p.GetRange(idx,p.Count-idx),tol); l.RemoveAt(l.Count-1); l.AddRange(r); return l;
  }
}
'@
$icons = @(
 @('cardiology','Cardiology',0,0), @('general-medicine','General Medicine',1,0), @('neurology','Neurology',2,0), @('clinical-genetics','Clinical Genetics',3,0),
 @('gynecology','Gynecology & Obstetrics',0,1), @('ophthalmology','Ophthalmology',1,1), @('dermatology','Dermatology',2,1), @('hematology','Hematology & Cellular Therapy',3,1),
 @('orthopedics','Orthopedics',0,2), @('diabetes','Diabetes & Endocrinology',1,2), @('immunology','Immunology',2,2), @('psychiatry','Psychiatry',3,2),
 @('dietetics','Dietetics & Nutrition',0,3), @('infectious','Infectious Diseases',1,3), @('pulmonology','Pulmonology',2,3), @('family-medicine','Family Medicine',3,3),
 @('internal-medicine','Internal Medicine',0,4), @('rheumatology','Rheumatology',1,4), @('gastro','Gastroenterology',2,4), @('nephrology','Nephrology',3,4),
 @('urology',"Urology & Men's Health",0,5), @('dentistry','Dentistry',1,5), @('pain','Pain Medicine',2,5)
)
$colX = @(66.6, 286.4, 506.1, 725.9); $rowY = @(396.1, 558.1, 720.1, 882.1, 1044.1, 1206.1)
$img = [Tracer]::ExtractJpeg($Pdf)
New-Item -ItemType Directory -Force $OutDir | Out-Null
$json = @{}
foreach($ic in $icons){
  $key=$ic[0]; $name=$ic[1]; $lx=$colX[$ic[2]]; $ly=$rowY[$ic[3]]
  $x0=[int](($lx-6)*4); $y0=[int](($ly-118)*4); $w=[int](62*4); $h=[int](64*4)
  $bb=$null; $paths=[Tracer]::TraceIcon($img,$x0,$y0,$w,$h,[ref]$bb)
  $cx=($bb[0]+$bb[2])/2; $cy=($bb[1]+$bb[3])/2; $s=[Math]::Max($bb[2]-$bb[0],$bb[3]-$bb[1])+2
  $vb=('{0} {1} {2} {2}' -f ([Math]::Round($cx-$s/2,2)).ToString([Globalization.CultureInfo]::InvariantCulture), ([Math]::Round($cy-$s/2,2)).ToString([Globalization.CultureInfo]::InvariantCulture), ([Math]::Round($s,2)).ToString([Globalization.CultureInfo]::InvariantCulture))
  $xn = [Security.SecurityElement]::Escape($name)
  $svg = "<svg xmlns=`"http://www.w3.org/2000/svg`" viewBox=`"$vb`" role=`"img`" aria-label=`"$xn`"><!-- Yas Clinic department icon (The Sadu Set): $xn --><g>$paths</g></svg>"
  [IO.File]::WriteAllText((Join-Path $OutDir "$key.svg"), $svg, (New-Object Text.UTF8Encoding $false))
  $json[$key] = "<svg aria-hidden=`"true`" xmlns=`"http://www.w3.org/2000/svg`" viewBox=`"$vb`">$paths</svg>"
  "{0,-20} viewBox {1,-28} {2,6} chars" -f $key,$vb,$paths.Length
}
$c=[Tracer]::Coral; if($c[3]-gt 0){ "coral avg: {0},{1},{2} ({3} px)" -f [int]($c[0]/$c[3]),[int]($c[1]/$c[3]),[int]($c[2]/$c[3]),$c[3] }
($json | ConvertTo-Json -Compress) | Set-Content -Encoding UTF8 (Join-Path $OutDir 'icons.json')
