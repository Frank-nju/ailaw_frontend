import React, { useLayoutEffect, useRef } from 'react';
import { Layout } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { gsap } from 'gsap';

const { Header, Content } = Layout;

const NAV_ITEMS = [
  { key: '/', label: '首页' },
  { key: '/#about', label: '关于我们' },
  { key: '/analysis', label: '智能办案辅助' },
  { key: '/history', label: '往期案例' },
];

const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const contentRef = useRef<HTMLDivElement>(null);
  const prevPath = useRef<string | null>(null);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    gsap.killTweensOf(el);

    const from = prevPath.current;
    prevPath.current = location.pathname;

    if (!from) {
      gsap.set(el, { opacity: 0, y: 16 });
      gsap.to(el, { opacity: 1, y: 0, duration: 0.85, ease: 'power2.out' });
      return;
    }

    const isForward = from === '/' && (location.pathname === '/analysis' || location.pathname === '/history');

    gsap.set(el, isForward ? { opacity: 0, x: 48 } : { opacity: 0, y: 10 });
    gsap.to(el, isForward
      ? { opacity: 1, x: 0, duration: 0.75, ease: 'power3.out' }
      : { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }
    );
  }, [location.pathname]);

  const handleNavClick = (key: string) => {
    if (key === '/#about') {
      if (location.pathname === '/') {
        document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/#about');
      }
    } else {
      navigate(key);
    }
  };

  return (
    <Layout style={{ background: 'transparent', minHeight: '100vh' }}>
      <Header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(10,8,7,0.92)', backdropFilter: 'blur(12px)',
        padding: '0 48px', position: 'sticky', top: 0, zIndex: 1000,
        height: 56, borderBottom: '1px solid rgba(212,167,106,0.08)',
      }}>
        <nav style={{ display: 'flex', gap: 48, flex: 1, justifyContent: 'center' }}>
          {NAV_ITEMS.map(item => {
            const isHashLink = item.key.includes('#');
            const isActive = isHashLink ? false : location.pathname === item.key;
            return (
            <span
              key={item.key}
              onClick={() => handleNavClick(item.key)}
              style={{
                color: isActive ? '#d4a76a' : 'rgba(255,255,255,0.75)',
                fontSize: 14, cursor: 'pointer', letterSpacing: '0.04em',
                borderBottom: isActive ? '2px solid #d4a76a' : '2px solid transparent',
                paddingBottom: 2, transition: 'color 0.35s',
              }}
            >
              {item.label}
            </span>
          );})}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'absolute', right: 48 }}>
          <Scale size={20} style={{ color: '#d4a76a' }} />
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ color: '#d4a76a', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em' }}>LEGAL</div>
            <div style={{ color: '#d4a76a', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em' }}>SERVICES</div>
          </div>
        </div>
      </Header>

      <Content style={{ padding: isHome ? 0 : '24px 48px' }}>
        <div key={location.pathname} ref={contentRef}>
          {children}
        </div>
      </Content>
    </Layout>
  );
};

export default MainLayout;
