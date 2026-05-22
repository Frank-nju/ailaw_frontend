import React from 'react';
import { Button, Card, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BrainCircuit, Gavel, Scale, FileSearch } from 'lucide-react';

const { Title, Paragraph } = Typography;

const Home: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-12 py-12">
      {/* Hero Section — 深色渐变背景，金色点缀 */}
      <div
        className="flex flex-col items-center text-center gap-6 py-20 px-8 rounded-2xl animate-fade-in"
        style={{
          background: 'linear-gradient(180deg, #1a1210 0%, #2d1c18 40%, #392521 100%)',
          boxShadow: '0 8px 48px rgba(26,18,16,0.30)',
        }}
      >
        <div className="law-badge mb-2">
          <BrainCircuit size={16} />
          <span>法律垂域大模型驱动</span>
        </div>
        <Title level={1} style={{ fontSize: '3.5rem', margin: 0, fontWeight: 800, letterSpacing: '-0.02em', color: '#ffffff' }}>
          数智衡刑{' '}
          <span style={{
            background: 'linear-gradient(135deg, #d4a76a 0%, #b87333 40%, #9d5711 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            智能办案辅助系统
          </span>
        </Title>
        <Paragraph style={{ fontSize: '1.125rem', color: '#b8a89a', maxWidth: 640, lineHeight: 1.7 }}>
          基于法律垂域大模型，为司法人员提供案件要素提取、相关法条判断与类案推送服务，提升办案效率与研判质量。
        </Paragraph>
        <div className="flex gap-4 mt-4">
          <Button
            type="primary"
            size="large"
            className="h-12 px-8 text-lg law-btn-primary"
            icon={<ArrowRight size={20} />}
            iconPosition="end"
            onClick={() => navigate('/analysis')}
          >
            立即开始分析
          </Button>
          <Button
            size="large"
            className="h-12 px-8 text-lg"
            style={{
              color: '#d4a76a',
              borderColor: 'rgba(212,167,106,0.30)',
              background: 'rgba(255,255,255,0.04)',
            }}
          >
            了解更多
          </Button>
        </div>
      </div>

      {/* 金色分割线 */}
      <hr className="law-divider" />

      {/* Features Section — 功能卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-4 md:px-12">
        <FeatureCard
          icon={<FileSearch style={{ color: '#9d5711' }} size={32} />}
          title="智能要点提取"
          description="自动分析案情文本，快速提取关键法律事实与情节，生成结构化案情摘要。"
        />
        <FeatureCard
          icon={<Scale style={{ color: '#87582f' }} size={32} />}
          title="相关法条判断"
          description="根据案件关键事实自动匹配高相关法条，并给出适用关联说明，辅助法条检索与审查。"
        />
        <FeatureCard
          icon={<Gavel style={{ color: '#5c3a2e' }} size={32} />}
          title="类案智能推送"
          description="通过语义匹配算法，精准推送相似历史案例，为判决提供有力参考。"
        />
      </div>
    </div>
  );
};

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string }> = ({ icon, title, description }) => (
  <Card
    className="law-card-glow h-full"
    bordered={false}
    style={{
      background: 'linear-gradient(135deg, #ffffff 0%, #faf8f5 100%)',
      borderLeft: '3px solid var(--law-gold)',
    }}
  >
    <div className="flex flex-col gap-4">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center mb-2"
        style={{
          background: 'linear-gradient(135deg, rgba(212,167,106,0.15) 0%, rgba(57,37,33,0.08) 100%)',
        }}
      >
        {icon}
      </div>
      <Title level={4} style={{ margin: 0, color: 'var(--law-dark)' }}>{title}</Title>
      <Paragraph style={{ color: 'var(--law-muted)', marginBottom: 0 }}>
        {description}
      </Paragraph>
    </div>
  </Card>
);

export default Home;
