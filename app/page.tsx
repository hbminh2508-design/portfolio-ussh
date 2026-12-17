import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, BookOpen, Files, ScrollText } from "lucide-react";
import { defaultProfile, type Profile, webUrl } from "@/lib/portfolio";
import { supabase } from "@/lib/supabase";

export const revalidate = 60;

export default async function HomePage() {
  const { data } = await supabase?.from("profiles").select("*").eq("id", "main").maybeSingle() ?? {};
  const profile: Profile = data ?? defaultProfile;
  const avatar = webUrl(profile.avatar_url);
  const background = webUrl(profile.background_url);

  return (
    <main id="noi-dung">
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="eyebrow"><span aria-hidden="true" /> Đại học Quốc gia Hà Nội</p>
            <h1>Portfolio <em>USSH</em></h1>
            <p className="school-name">Trường Đại học Khoa học Xã hội<br className="desktop-break" /> và Nhân văn</p>
            <div className="hero-actions">
              <Link className="button button-gold" href="/baituong">Xem tài liệu <ArrowUpRight size={17} /></Link>
              <a className="hero-link" href="#ho-so">Hồ sơ sinh viên <ArrowDown size={15} /></a>
            </div>
          </div>
          <div className="hero-seal" aria-hidden="true">
            <div className="seal-ring"><Image src="/logo-ussh.png" alt="" width={447} height={447} priority /></div>
          </div>
        </div>
        <div className="ornament" aria-hidden="true" />
      </section>

      <div className="container home-content">
        <section id="ho-so" className="profile-card">
          {background && <div className="profile-background" style={{ backgroundImage: `url(${JSON.stringify(background)})` }} />}
          <div className="profile-icon">
            {avatar
              ? <Image src={avatar} width={84} height={84} alt="" unoptimized />
              : <BookOpen size={29} aria-hidden="true" />}
          </div>
          <div className="profile-intro">
            <p className="eyebrow">Hồ sơ sinh viên</p>
            <h2>{profile.full_name || "Thông tin sinh viên"}</h2>
            <p>{profile.intro_text || defaultProfile.intro_text}</p>
          </div>
          <dl className="profile-details">
            <div><dt>Học phần</dt><dd>{profile.course_name}</dd></div>
            {profile.student_id && <div><dt>Mã sinh viên</dt><dd>{profile.student_id}</dd></div>}
            {profile.class_name && <div><dt>Lớp</dt><dd>{profile.class_name}</dd></div>}
          </dl>
        </section>

        <section className="home-links" aria-label="Nội dung học tập">
          <Link href="/baituong" className="section-link">
            <Files aria-hidden="true" /><span><strong>Kho tài liệu</strong><small>Bài tập theo tuần và các PDF đã công bố</small></span><ArrowUpRight size={20} aria-hidden="true" />
          </Link>
          <Link href="/tongket" className="section-link">
            <ScrollText aria-hidden="true" /><span><strong>Tổng kết học phần</strong><small>Nhìn lại quá trình học và các kỹ năng đã rèn luyện</small></span><ArrowUpRight size={20} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </main>
  );
}
