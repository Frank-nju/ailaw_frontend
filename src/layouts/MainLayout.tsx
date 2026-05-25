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
    <Layout className="min-h-screen">
      <Header 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          background: '#fff',
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          padding: '0 24px',
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          height: 64
        }}
      >
        <div className="flex items-center mr-12 cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
            <Scale className="text-white" size={20} />
          </div>
          <span className="text-xl font-bold text-gray-800 tracking-wide">数智衡刑</span>
        </div>
        
        <Menu
          theme="light"
          mode="horizontal"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ flex: 1, borderBottom: 'none', fontSize: '15px' }}
        />

        <div className="flex items-center gap-4">
          <Button type="text" icon={<User size={18} />}>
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
      
      <Footer style={{ textAlign: 'center', color: '#888' }}>
        数智衡刑 ©2025 Created by AI Law Tech
      </Footer>
    </Layout>
  );
};

export default MainLayout;
