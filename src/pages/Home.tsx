import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, BarChart2, FileText, ShieldCheck } from 'lucide-react';
import { fetchHistory } from '../services/api';
import type { HistoryItem } from '../services/api';

const FEATURES = [
  { icon: <Search size={22} />, title: '类案精准匹配', desc: '突破关键词检索局限，基于语义理解精准定位相似案例。' },
  { icon: <BarChart2 size={22} />, title: '多维度量刑参考', desc: '综合案情要素与类案分布，自动生成量刑范围参考。' },
  { icon: <FileText size={22} />, title: '一键文书生成', desc: '根据分析结果自动输出规范化的量刑报告。' },
  { icon: <ShieldCheck size={22} />, title: '合规风险校验', desc: 'AI辅助意见全程透明化标注，可追溯、可解释。' },
];

const SECTION_LABELS = ['首页', '关于我们', '智能办案辅助', '往期案例'];

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [caseInput, setCaseInput] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [activeSection, setActiveSection] = useState(window.location.hash === '#about' ? 1 : 0);
  const sectionsRef = useRef<(HTMLElement | null)[]>([]);
  const pageRef = useRef(window.location.hash === '#about' ? 1 : 0);

  // IntersectionObserver — 触发 section 淡入动画
  useEffect(() => {
    const els = sectionsRef.current.filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            (e.target as HTMLElement).classList.add('visible');
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (i: number) => {
    if (i === pageRef.current) return;
    pageRef.current = i;
    setActiveSection(i);
    sectionsRef.current[i]?.scrollIntoView({ behavior: 'smooth' });
  };

  // 全屏翻页 — 侦测滚轮信号即锁定切换到下一页
  useEffect(() => {
    let locked = false;
    let acc = 0;
    const total = 3;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (locked) return;
      acc += e.deltaY;
      if (acc > 50) {
        if (pageRef.current >= total) { acc = 0; return; }
        locked = true; acc = 0; pageRef.current++;
        sectionsRef.current[pageRef.current]?.scrollIntoView({ behavior: 'smooth' });
        setActiveSection(pageRef.current);
        setTimeout(unlock, 1200);
      } else if (acc < -50) {
        if (pageRef.current <= 0) { acc = 0; return; }
        locked = true; acc = 0; pageRef.current--;
        sectionsRef.current[pageRef.current]?.scrollIntoView({ behavior: 'smooth' });
        setActiveSection(pageRef.current);
        setTimeout(unlock, 1200);
      }
    };

    const unlock = () => { locked = false; };
    const onScrollEnd = () => unlock();

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scrollend', onScrollEnd);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scrollend', onScrollEnd);
    };
  }, []);

  useEffect(() => {
    fetchHistory(1, 4)
      .then(r => setHistory(r.data))
      .catch(() => {})
      .finally(() => setHistoryLoading(false));
  }, []);

  const handleAnalyze = () => {
    navigate('/analysis', caseInput.trim() ? { state: { caseText: caseInput } } : undefined);
  };

  return (
    <div>

      {/* 左侧导航点 */}
      <nav aria-label="页面导航" style={{
        position: 'fixed', left: '2vw', top: '50%', transform: 'translateY(-50%)',
        display: 'flex', flexDirection: 'column', gap: '2.2vh', zIndex: 100,
      }}>
        {SECTION_LABELS.map((label, i) => (
          <button
            key={i}
            onClick={() => scrollToSection(i)}
            title={label}
            style={{
              width: activeSection === i ? 10 : 6,
              height: activeSection === i ? 10 : 6,
              borderRadius: '50%',
              border: 'none',
              background: activeSection === i ? '#9d5711' : 'rgba(180,140,90,0.4)',
              boxShadow: activeSection === i ? '0 0 8px rgba(157,87,17,0.5)' : 'none',
              cursor: 'pointer',
              padding: 0,
              transition: 'all 0.5s cubic-bezier(0.25,1,0.5,1)',
            }}
          />
        ))}
      </nav>

      {/* Page 1: Hero */}
      <section ref={(el) => { sectionsRef.current[0] = el; }} style={{ height: '100vh', minHeight: 600, position: 'relative', overflow: 'hidden', background: 'linear-gradient(90deg,#07070b 0%,#392622 100%)', display: 'flex', flexDirection: 'column' }}>
        <img src="/design_imgs/canva_C.jpg" alt="" style={{ position: 'absolute', top: '-3%', left: '-3%', width: '106%', height: '106%', objectFit: 'cover', objectPosition: 'center 30%', opacity: 0.92 }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(95deg,rgba(7,7,11,0.82) 0%,rgba(7,7,11,0.55) 55%,rgba(7,7,11,0.05) 100%)' }} />

        <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 10.5vw', paddingBottom: '29vh' }}>
          <h1 className="hero-h1" style={{ fontSize: '5.5vw', fontWeight: 900, color: '#fff', margin: '0 0 0.15em', lineHeight: 1.1 }}>数智衡刑</h1>
          <h2 className="hero-h2" style={{ fontSize: '3.4vw', fontWeight: 500, color: '#fff', margin: '0 0 0.8em', lineHeight: 1.3 }}>基于垂域大模型的量刑辅助专家系统</h2>
          <p className="hero-p" style={{ fontSize: '1.37vw', fontWeight: 300, color: '#fff', margin: '0 0 1.5em', lineHeight: 1.7, maxWidth: '38vw' }}>
            专为基层司法场景打造的智能量刑辅助平台，融合刑事裁判逻辑与AI语义检索，让类案匹配更精准、量刑分析更有据。
          </p>
          <div className="hero-btn">
            <button onClick={() => navigate('/analysis')} className="cta-btn" style={{ background: 'linear-gradient(90deg,#503134 0%,#8c5b2d 100%)', color: '#fff', border: 'none', borderRadius: 10, padding: '0.6em 1.8em', fontSize: '1.37vw', fontWeight: 600, cursor: 'pointer', letterSpacing: '0.06em', display: 'inline-flex', alignItems: 'center', gap: '0.5em' }}>
              立即开始分析 <ArrowRight size={16} />
            </button>
          </div>
        </div>

        <div style={{ position: 'absolute', top: '14%', right: '4.7vw', display: 'flex', alignItems: 'center', gap: 8, zIndex: 2 }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9d5711" strokeWidth="1.5"><path d="M12 3v18M3 9l9-6 9 6M5 9l-2 6h4L5 9zM19 9l-2 6h4L19 9zM3 21h18"/></svg>
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ color: '#9d5711', fontSize: '0.85vw', fontWeight: 700, letterSpacing: '0.15em' }}>LEGAL</div>
            <div style={{ color: '#9d5711', fontSize: '0.85vw', fontWeight: 700, letterSpacing: '0.15em' }}>SERVICES</div>
          </div>
        </div>

        <div style={{ position: 'absolute', bottom: '3vh', left: '10.5%', right: '10.5%', background: '#fff', borderRadius: 10, padding: '2vh 0', zIndex: 2, display: 'grid', gridTemplateColumns: 'repeat(4,1fr)' }}>
          {FEATURES.map((f, i) => (
            <div key={i} style={{ textAlign: 'center', padding: '1.5vh 1.5vw', borderLeft: i > 0 ? '1px solid #f0f0f0' : 'none' }}>
              <div style={{ width: '4vw', height: '4vw', minWidth: 40, minHeight: 40, maxWidth: 54, maxHeight: 54, borderRadius: '50%', background: '#efefef', margin: '0 auto 0.8em', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5d5d5d' }}>
                {f.icon}
              </div>
              <div style={{ fontWeight: 700, fontSize: '1.37vw', color: '#5d5d5d', marginBottom: '0.4em', letterSpacing: '0.03em' }}>{f.title}</div>
              <div style={{ fontSize: '0.97vw', color: '#5d5d5d', lineHeight: 1.5, fontWeight: 300 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Page 2: 关于我们 */}
      <section id="about" ref={(el) => { sectionsRef.current[1] = el; }} className="section-animate" style={{ height: '100vh', minHeight: 600, background: 'linear-gradient(90deg,#07070b 0%,#392622 100%)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: '10.5vw', top: '13%', maxWidth: '50vw', zIndex: 1 }}>
          <h2 className="reveal reveal-d0" style={{ fontSize: '2vw', fontWeight: 700, color: '#fff', margin: '0 0 0.2em' }}>关于我们</h2>
          <div className="reveal reveal-d1" style={{ color: '#9d5711', fontSize: '1.1vw', fontWeight: 700, letterSpacing: '0.15em', marginBottom: '1.8em', textTransform: 'uppercase' }}>about Us</div>
          <p className="reveal reveal-d2" style={{ color: '#fff', fontSize: '1.37vw', fontWeight: 300, lineHeight: 1.8, marginBottom: '1.4em' }}>
            我们源于一个朴素的信念：技术应当让司法更公正，而非更复杂。自项目启动以来，我们始终聚焦司法智能化的落地场景，致力于成为基层司法工作者的智能办案伙伴。我们不只解决单点问题，更注重让AI真正融入一线办案流程，让每一次裁决都有据可依。
          </p>
          <p className="reveal reveal-d3" style={{ color: '#fff', fontSize: '1.37vw', fontWeight: 300, lineHeight: 1.8, margin: 0 }}>
            专业：扎根刑事裁判逻辑，做司法AI领域的深耕者。<br/>
            务实：从一线办案需求出发，打造可落地的轻量化方案。<br/>
            透明：AI辅助意见全程可追溯、可解释，拒绝黑箱算法。<br/>
            前瞻：关注司法智能化趋势，为数字化升级提供持续支撑。
          </p>
        </div>

        <div style={{ position: 'absolute', left: '65.3%', right: '3.9%', top: '12.2%', bottom: '10%', borderRadius: 8, overflow: 'hidden', boxShadow: '0 12px 48px rgba(0,0,0,0.5)', background: '#1a1008' }}>
          <img src="/design_imgs/canva_B.jpg" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 50%' }} />
        </div>

        <div style={{ position: 'absolute', left: '42%', right: '16%', top: '80%', bottom: '6%', background: '#fff', borderRadius: 8, padding: '0.8em 1.2em', boxShadow: '0 4px 20px rgba(0,0,0,0.22)', zIndex: 2, display: 'flex', alignItems: 'center' }}>
          <p style={{ color: '#323232', fontSize: '1.05vw', lineHeight: 1.7, margin: 0, fontWeight: 300 }}>
            运用前沿的AI技术与扎实的刑事裁判知识，为司法工作者提供精准、可解释、高效的量刑辅助方案，让每一次裁决都在数智支撑下行稳致远。
          </p>
        </div>
      </section>

      {/* Page 3: 智能办案辅助 */}
      <section ref={(el) => { sectionsRef.current[2] = el; }} className="section-animate" style={{ height: '100vh', minHeight: 600, background: '#efefef', display: 'flex', alignItems: 'center', padding: '5vh 10.5vw' }}>
        <div style={{ width: '100%', display: 'flex', gap: '4vw', alignItems: 'flex-start' }}>
          <div style={{ flexShrink: 0, width: '16vw' }}>
            <h2 className="reveal reveal-d0" style={{ fontSize: '2vw', fontWeight: 700, color: '#000', margin: '0 0 0.3em' }}>智能办案辅助</h2>
            <div className="reveal reveal-d1" style={{ color: '#9d5711', fontSize: '1.2vw', fontWeight: 700, letterSpacing: '0.12em', lineHeight: 1.5, textTransform: 'uppercase' }}>Intelligent Case<br/>Assistance</div>
          </div>
          <div style={{ flex: 1 }}>
            <p className="reveal reveal-d2" style={{ color: '#000', fontSize: '1.56vw', fontWeight: 300, lineHeight: 1.6, margin: '0 0 2em' }}>
              智能办案辅助系统融合刑事裁判逻辑与AI语义检索技术，围绕"检索—分析—输出—校验"四大环节，为司法工作者提供可追溯、可解释的量刑辅助方案。不是冷冰冰的黑箱算法，而是看得见推演过程的智能助手。
            </p>
            <div className="reveal reveal-d3" style={{ background: '#fff', borderRadius: 8, padding: '1.5em', boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
              <div style={{ fontSize: '1.1vw', color: '#555', marginBottom: '0.8em', fontWeight: 500 }}>快速开始 → 进入完整分析页面</div>
              <textarea value={caseInput} onChange={e => setCaseInput(e.target.value)} placeholder="请输入案情描述..." rows={3} style={{ width: '100%', resize: 'none', border: '1px solid #e0d8cc', borderRadius: 6, padding: '0.8em', fontSize: '1.1vw', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', color: '#333', lineHeight: 1.6 }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.8em' }}>
                <button onClick={handleAnalyze} className="cta-btn" style={{ background: 'linear-gradient(90deg,#503134 0%,#8c5b2d 100%)', color: '#fff', border: 'none', borderRadius: 6, padding: '0.55em 1.6em', fontSize: '1.1vw', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>开始分析 <ArrowRight size={14} /></button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Page 4: 往期案例 */}
      <section ref={(el) => { sectionsRef.current[3] = el; }} className="section-animate" style={{ height: '100vh', minHeight: 600, background: 'linear-gradient(90deg,#07070b 0%,#392622 100%)', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '5vh 10.5vw' }}>
        <h2 className="reveal reveal-d0" style={{ fontSize: '2vw', fontWeight: 700, color: '#fff', margin: '0 0 0.2em' }}>往期案例</h2>
        <div className="reveal reveal-d1" style={{ color: '#9d5711', fontSize: '1.2vw', fontWeight: 700, letterSpacing: '0.15em', marginBottom: '3vh', textTransform: 'uppercase' }}>Previous stories</div>

        {historyLoading ? (
          [0,1,2,3].map(i => (
            <div key={i} style={{ height: '5vh', borderBottom: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)', borderRadius: 4, marginTop: '1vh', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ))
        ) : history.length > 0 ? (
          history.map((item, idx) => (
            <div key={item.id} onClick={() => navigate('/history', { state: { highlightId: item.id } })} className="reveal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2vh 0', borderBottom: '1px solid rgba(255,255,255,0.12)', cursor: 'pointer', animationDelay: `${0.35 + idx * 0.14}s` }}>
              <span style={{ color: '#fff', fontSize: '1.6vw', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '80%' }}>{item.case_text.slice(0, 45)}{item.case_text.length > 45 ? '...' : ''}</span>
              <button style={{ width: '4.5vw', minWidth: 44, height: '3.2vh', minHeight: 28, borderRadius: 6, background: '#87582f', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, marginLeft: '2vw' }}><ArrowRight size={16} color="#fff" /></button>
            </div>
          ))
        ) : (
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1.37vw', textAlign: 'center', padding: '4vh 0' }}>
            暂无历史记录，<span onClick={() => navigate('/analysis')} style={{ color: '#9d5711', cursor: 'pointer', textDecoration: 'underline' }}>立即开始第一次分析</span>
          </div>
        )}

        {history.length > 0 && (
          <div style={{ marginTop: '3vh', textAlign: 'right' }}><span onClick={() => navigate('/history')} style={{ color: '#9d5711', fontSize: '1.1vw', cursor: 'pointer', letterSpacing: '0.05em' }}>查看全部记录 →</span></div>
        )}
      </section>

    </div>
  );
};

export default Home;
