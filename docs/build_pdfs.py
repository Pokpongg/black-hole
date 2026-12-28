"""Build bilingual physics notes with embedded Thai font and shaped text."""
from pathlib import Path
import fitz
from html import escape
P=Path(__file__).parent
fontdir=Path('/usr/share/fonts/truetype/noto')
archive=fitz.Archive(str(fontdir))
CSS="""@font-face{font-family:noto;src:url(NotoSans-Regular.ttf)}
@font-face{font-family:thai;src:url(NotoSansThai-Regular.ttf)}
body{font-family:thai,noto,sans-serif;font-size:11pt;color:#263746;line-height:1.55}
h2{font-size:19pt;color:#172b3b;margin:0 0 12pt} p{margin:0 0 10pt}
.eq{font-family:noto,thai,sans-serif;font-size:10.5pt;background:#f1f4f6;padding:7pt;color:#17364c;margin:6pt 0 10pt}
.ref{font-size:9pt;color:#435666}"""
def eq(t):return '<p class="eq">'+escape(t)+'</p>'
def para(t):return '<p>'+escape(t)+'</p>'
pages=[
 ('Spacetime and observer','ปริภูมิเวลาและผู้สังเกต',[
 ('We use Boyer–Lindquist coordinates and geometrized units G = c = M = 1. The spin a = J/M² is restricted to 0–0.998, with a prograde equatorial disk. The Kerr metric is stationary and axisymmetric.',
 'ใช้พิกัด Boyer–Lindquist และหน่วยเรขาคณิต G = c = M = 1 โดยกำหนดสปิน a = J/M² ระหว่าง 0 ถึง 0.998 และจานสะสมมวลหมุนทิศเดียวกับหลุมดำ เมตริก Kerr ไม่ขึ้นกับเวลาและสมมาตรรอบแกน'),
 ('Σ = r² + a² cos²θ; Δ = r² − 2r + a²',''),
 ('ds² = −(1−2r/Σ)dt² − (4ar sin²θ/Σ)dt dφ + (Σ/Δ)dr² + Σdθ² + (r²+a²+2a²r sin²θ/Σ)sin²θ dφ²',''),
 ('The event horizon is the outer root of Δ = 0. The stationary-limit surface is where g_tt = 0; neither is rendered as an emitting surface.',
 'ขอบฟ้าเหตุการณ์คือรากนอกของ Δ = 0 ส่วนขอบเขต ergosphere คือบริเวณที่ g_tt = 0 ทั้งสองไม่ใช่พื้นผิวที่เปล่งแสงในแบบจำลอง'),
 ('r₊ = 1 + √(1−a²); r_ergo(θ) = 1 + √(1−a² cos²θ)',''),
 ('A camera at infinity has screen coordinates (α, β) and inclination i measured from the spin axis. With photon energy normalized to unity, the conserved axial angular momentum ξ and Carter constant η are:',
 'กล้องที่อนันต์ใช้พิกัดบนจอ (α, β) และมุมเอียง i เทียบกับแกนหมุน เมื่อปรับพลังงานโฟตอนเป็นหนึ่ง โมเมนตัมเชิงมุมตามแกน ξ และค่าคงที่ Carter η คือ'),
 ('ξ = −α sin i; η = β² + (α² − a²)cos² i',''),
 ('Dragging changes observer inclination and azimuth. Since the metric is axisymmetric, azimuth changes the view of the nonaxisymmetric plasma texture, not the stationary shadow. Pan and zoom change screen coordinates; they do not translate the observer to a finite physical radius.',
 'การลากเปลี่ยนมุมเอียงและมุมรอบแกนของกล้อง เนื่องจากเมตริกสมมาตรรอบแกน การหมุนแนวนอนจึงเปลี่ยนลวดลายพลาสมา แต่ไม่เปลี่ยนเงานิ่ง การเลื่อนและซูมเปลี่ยนพิกัดจอ ไม่ใช่การย้ายผู้สังเกตไปยังรัศมีจำกัด')]),
 ('Null geodesics and photon rings','เส้นทางโฟตอนและวงแหวนแสง',[
 ('Separation of the null Hamilton–Jacobi equation gives radial and polar potentials in Mino time γ, defined by dλ = Σ dγ for an affine parameter λ. With P = r²+a²−aξ and K = (ξ−a)²+η:',
 'การแยกตัวแปรของสมการ Hamilton–Jacobi สำหรับแสงให้ศักย์รัศมีและมุมในเวลา Mino γ โดย dλ = Σ dγ สำหรับพารามิเตอร์แอฟไฟน์ λ กำหนด P = r²+a²−aξ และ K = (ξ−a)²+η'),
 ('(dr/dγ)² = R = P² − ΔK; (dθ/dγ)² = η + a² cos²θ − ξ² cot²θ',''),
 ('dφ/dγ = ξ csc²θ − a + aP/Δ; dt/dγ = (r²+a²)P/Δ + a(ξ−a sin²θ)',''),
 ('Use u = 1/r and μ = cosθ to avoid the infinite observer radius. Substitution into the squared velocities gives:',
 'ใช้ u = 1/r และ μ = cosθ เพื่อหลีกเลี่ยงรัศมีอนันต์ของผู้สังเกต เมื่อแทนตัวแปรลงในสมการกำลังสองของความเร็ว จะได้'),
 ('U(u) = [1+(a²−aξ)u²]² − Ku²(1−2u+a²u²)\nQ(μ) = η + (a²−ξ²−η)μ² − a²μ⁴',''),
 ('u″ = U′/2; μ″ = Q′/2; (u,u′,μ,μ′)₀ = (0,1,cos i,β sin i)',''),
 ('Differentiating the squared velocities removes sign-switching at ordinary turning points. The GPU integrates this four-variable system with RK4, plus midpoint quadrature of φ and t in the past-directed sense. Step size scales with impact parameter and is shortened near the horizon. Disk crossings are interpolated at μ = 0. Multiple crossings produce higher-order lensed images; finite optical depth and resolution limit visible photon rings.',
 'หาอนุพันธ์ของสมการความเร็วยกกำลังสองเพื่อให้ผ่านจุดกลับทิศได้ GPU ใช้ RK4 กับตัวแปรสี่ตัว และอินทิเกรต φ กับ t แบบจุดกึ่งกลางในทิศย้อนเวลา ปรับขนาดก้าวตามระยะกระทบและลดก้าวใกล้ขอบฟ้าเหตุการณ์ คำนวณตำแหน่งตัดจานเมื่อ μ = 0 หลายครั้ง จึงเกิดภาพเลนส์ลำดับสูง แต่ความทึบแสงและความละเอียดจำกัดวงแหวนที่มองเห็น'),
 ('Time delay is integrated only inside r = 80M to remove the distant divergent segment. It retards procedural emission, not the stationary NT flux. This is a finite-cutoff approximation, not a calibrated observer arrival time.',
 'อินทิเกรตเวลาหน่วงเฉพาะภายใน r = 80M เพื่อตัดส่วนไกลที่ลู่ออก ใช้ปรับเฟสการเปล่งแสงตามเวลา ไม่เปลี่ยนฟลักซ์ NT ที่คงตัว จึงเป็นการประมาณแบบตัดรัศมี ไม่ใช่เวลาถึงผู้สังเกตที่สอบเทียบแล้ว')]),
 ('Accretion, spectrum and transfer','การสะสมมวล สเปกตรัม และการถ่ายโอนรังสี',[
 ('Circular equatorial prograde orbits give E, L and Ω. Let D = r^(3/4)√(r^(3/2)−3√r+2a). The ISCO follows the standard Kerr root.',
 'วงโคจรกลมบนระนาบศูนย์สูตรทิศเดียวกับการหมุนให้ค่า E, L และ Ω กำหนด D = r^(3/4)√(r^(3/2)−3√r+2a) และใช้ราก ISCO ตามสมการมาตรฐานของ Kerr'),
 ('E = (r^(3/2)−2√r+a)/D; L = (r²−2a√r+a²)/D; Ω = 1/(r^(3/2)+a)',''),
 ('Z₁ = 1 + (1−a²)^(1/3)[(1+a)^(1/3)+(1−a)^(1/3)]\nZ₂ = √(3a²+Z₁²); r_ISCO = 3+Z₂−√[(3−Z₁)(3+Z₁+2Z₂)]',''),
 ('Conservation of mass, angular momentum and energy with a zero-torque ISCO gives the Novikov–Thorne (Page–Thorne) one-sided flux. UMBRA tabulates the integral using trapezoidal quadrature, over r_ISCO to 32M, dropping the common dimensional normalization.',
 'การอนุรักษ์มวล โมเมนตัมเชิงมุม และพลังงาน โดยให้ทอร์กเป็นศูนย์ที่ ISCO นำไปสู่ฟลักซ์ด้านเดียวของ Novikov–Thorne (Page–Thorne) โปรแกรมคำนวณอินทิกรัลแบบสี่เหลี่ยมคางหมู ตั้งแต่ ISCO ถึง 32M โดยละตัวคูณหน่วยร่วม'),
 ('F(r) = −ṁ Ω′/[4πr(E−ΩL)²] ∫[r_ISCO,r] (E−ΩL)L′ dr',''),
 ('T_eff = (F/σ)^(1/4); g = ν_obs/ν_em = (E−ΩL)/(1−Ωξ)',''),
 ('I_ν/ν³ is invariant along vacuum rays. For a blackbody, I_ν,obs = g³ B_(ν/g)(T) = B_ν(gT); bolometric intensity scales as g⁴. The renderer samples three dimensionless Planck bands with an illustrative temperature scale.',
 'I_ν/ν³ คงที่ตามเส้นทางแสงในสุญญากาศ สำหรับวัตถุดำ I_ν,obs = g³ B_(ν/g)(T) = B_ν(gT) ความเข้มรวมทุกความถี่แปรตาม g⁴ โปรแกรมใช้สามย่านความถี่ Planck แบบไร้หน่วยและสเกลอุณหภูมิเพื่อสื่อภาพ'),
 ('B_ν(T) = (2hν³/c²) / [exp(hν/kT)−1]','')]),
 ('Transfer, verification and limitations','การตรวจสอบและข้อจำกัดของแบบจำลอง',[
 ('For an absorbing and emitting medium without scattering, dI_ν/ds = j_ν − α_ν I_ν. Over a constant-source segment the formal solution yields the following front-to-back compositing rule, with optical depth τ = α_ν Δs and accumulated transmission T:',
 'สำหรับตัวกลางที่เปล่งแสงและดูดกลืนโดยไม่มีการกระเจิง dI_ν/ds = j_ν − α_ν I_ν หากฟังก์ชันแหล่งกำเนิดคงที่ในช่วงสั้น จะได้กฎสะสมแสงจากด้านหน้าไปด้านหลัง โดยความลึกเชิงแสง τ = α_ν Δs และการส่งผ่านสะสม T'),
 ('I ← I + T S(1−e^(−τ)); T ← T e^(−τ); Δs ≈ Σ Δγ/g',''),
 ('The optional plasma layer approximates turbulence with a Gaussian vertical profile, radial power law and rotating sinusoidal perturbations. It uses a circular-orbit redshift outside ISCO, grey opacity and a phenomenological thermal source. The thin disk uses fixed opacity 0.82. No magnetic fields, fluid conservation equations, scattering, polarization or actual GRMHD data are solved or imported.',
 'ชั้นพลาสมาเสริมประมาณความปั่นป่วนด้วยรูปทรง Gaussian ในแนวตั้ง กฎกำลังแนวรัศมี และคลื่นไซน์ที่หมุน ใช้เรดชิฟต์ของวงโคจรกลมนอก ISCO ค่าดูดกลืนไม่ขึ้นกับความถี่ และแหล่งกำเนิดความร้อนเชิงประจักษ์ จานบางใช้ความทึบ 0.82 ไม่ได้แก้สนามแม่เหล็ก สมการอนุรักษ์ของไหล การกระเจิง โพลาไรเซชัน หรือใช้ข้อมูล GRMHD จริง'),
 ('Validation: numerical unit tests verify the Schwarzschild limit (r₊=2, ISCO=6, photon sphere r=3 and b=√27), the near-extreme ISCO, potential derivatives, initial screen constants and nonnegative finite flux. GLSL ES 3.00 shaders compile and link in Mesa EGL. No independent image benchmark or real-device browser test is claimed.',
 'การตรวจสอบ: ทดสอบขีดจำกัด Schwarzschild (r₊=2, ISCO=6, วงโคจรโฟตอน r=3 และ b=√27), ISCO ที่สปินสูง อนุพันธ์ของศักย์ ค่าคงที่จากจอ และฟลักซ์ไม่ติดลบและจำกัด shader GLSL ES 3.00 คอมไพล์และลิงก์ผ่าน Mesa EGL ยังไม่ได้เทียบภาพกับแบบจำลองอิสระหรือทดสอบเบราว์เซอร์บนอุปกรณ์จริง'),
 ('Limits: finite RK4 step budget (1250), near-horizon cutoff, single-precision arithmetic, approximate opacity and delay, no absolute mass/accretion rate calibration. ASCII glyph sampling and tone mapping sacrifice photometric fidelity. This is an educational renderer, not a scientific inference pipeline.',
 'ข้อจำกัด: จำนวนก้าว RK4 จำกัด 1250 ก้าว ตัดใกล้ขอบฟ้าเหตุการณ์ ความแม่นยำตัวเลขแบบ single precision ค่าความทึบและเวลาหน่วงโดยประมาณ ไม่มีการสอบเทียบมวลหรืออัตราสะสมมวล การแปลงเป็น ASCII และโทนภาพทำให้ความเข้มไม่ตรงเชิงโฟโตเมตรี เหมาะสำหรับการเรียนรู้ ไม่ใช่เครื่องมืออนุมานข้อมูลทางวิทยาศาสตร์')])
]
refs=['Bardeen, Press & Teukolsky (1972), ApJ 178, 347. doi:10.1086/151796.',
'Page & Thorne (1974), ApJ 191, 499. doi:10.1086/152990.',
'Gralla & Lupsasca (2020), Phys. Rev. D 101, 044032. arXiv:1910.12881.',
'Gralla & Lupsasca (2020), Phys. Rev. D 101, 044031. arXiv:1910.12873.',
'Younsi, Wu & Fuerst (2012), A&A 545, A13. doi:10.1051/0004-6361/201219599.']
for lang in ('EN','TH'):
 doc=fitz.open()
 for j,(en,th,items) in enumerate(pages):
  p=doc.new_page(width=595,height=842)
  p.draw_rect(fitz.Rect(0,0,595,65),color=None,fill=(.06,.11,.16))
  p.insert_text((42,29),'U M B R A',fontname='hebo',fontsize=17,color=(1,.88,.68))
  p.insert_text((42,47),'KERR OBSERVATORY  /  PHYSICS NOTES  /  '+lang,fontsize=9,color=(.75,.82,.86))
  html='<h2>'+ (en if lang=='EN' else th)+'</h2>'
  for e,t in items:
   html+=eq(e) if not t else para(e if lang=='EN' else t)
  if j==len(pages)-1:html+='<p class="ref"><b>References</b><br>'+'<br>'.join(map(escape,refs))+'</p>'
  spare,scale=p.insert_htmlbox(fitz.Rect(43,84,552,801),html,css=CSS,archive=archive,scale_low=.80)
  assert spare>=0,(lang,j,spare,scale)
  p.draw_line((43,810),(552,810),color=(.75,.80,.83))
  p.insert_text((43,827),'UMBRA  /  Educational model   •   2026-12-28',fontsize=9,color=(.35,.41,.45))
  p.insert_text((530,827),str(j+1)+' / '+str(len(pages)),fontsize=9)
 doc.subset_fonts()
 doc.save(P/('UMBRA_Physics_'+lang+'.pdf'),garbage=4,deflate=True)
 print(lang,len(doc),'pages')
