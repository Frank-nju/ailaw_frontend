import React from 'react';
import { Layout, Menu, Button, theme } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { Scale, FileText, History, User } from 'lucide-react';

const { Header, Content, Footer } = Layout;

const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    token: { borderRadiusLG },
  } = theme.useToken();

  const menuItems = [
    {
      key: '/',
      icon: <Scale size={18} />,
      label: '首页',
    },
    {
      key: '/analysis',
      icon: <FileText size={18} />,
      label: '智能办案辅助',
    },
    {
      key: '/history',
      icon: <History size={18} />,
      label: '历史记录',
    },
  ];

  return (
    <Layout className="min-h-screen" style={{ background: 'var(--law-bg)' }}>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          background: 'linear-gradient(135deg, #1a1210 0%, #392521 100%)',
          boxShadow: '0 2px 16px rgba(26,18,16,0.30)',
          padding: '0 24px',
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          height: 64,
          borderBottom: '1px solid rgba(212,167,106,0.12)',
        }}
      >
        <div className="flex items-center mr-12 cursor-pointer" onClick={() => navigate('/')}>
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center mr-3"
            style={{
              background: 'linear-gradient(135deg, #9d5711 0%, #b87333 100%)',
              boxShadow: '0 2px 12px rgba(157,87,17,0.30)',
            }}
          >
            <Scale className="text-white" size={20} />
          </div>
          <span className="text-xl font-bold tracking-wide" style={{ color: '#d4a76a', letterSpacing: '0.06em' }}>
            数智衡刑
          </span>
        </div>

        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{
            flex: 1,
            borderBottom: 'none',
            fontSize: '15px',
            background: 'transparent',
          }}
        />

        <div className="flex items-center gap-4">
          <Button
            type="text"
            icon={<User size={18} />}
            style={{ color: '#d4a76a' }}
          >
            法官助理
          </Button>
        </div>
      </Header>

      <Content style={{ padding: '24px 48px', marginTop: 0 }}>
        <div
          style={{
            minHeight: 380,
            background: 'transparent',
            borderRadius: borderRadiusLG,
          }}
        >
          {children}
        </div>
      </Content>

      <Footer style={{
        textAlign: 'center',
        color: 'var(--law-muted)',
        background: '#f5f0ea',
        borderTop: '1px solid var(--law-border)',
      }}>
        数智衡刑 ©2025 Created by AI Law Tech
      </Footer>
    </Layout>
  );
};

export default MainLayout;
