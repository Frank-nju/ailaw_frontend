import React from 'react';
import { Button, Card, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BrainCircuit, Gavel, Scale, FileSearch } from 'lucide-react';

const { Title, Paragraph } = Typography;

const Home: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-12 py-12">
      {/* Hero Section */}
      <div className="flex flex-col items-center text-center gap-6 py-16 animate-fade-in">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-sm font-medium mb-4">
          <BrainCircuit size={16} />
          <span>法律垂域大模型驱动</span>
        </div>
        <Title level={1} style={{ fontSize: '3.5rem', margin: 0, fontWeight: 800, letterSpacing: '-0.02em' }}>
          数智衡刑 <span className="text-blue-600">AI 辅助判决系统</span>
        </Title>
        <Paragraph className="text-xl text-gray-500 max-w-2xl">
          基于深度学习的法律大模型，为司法人员提供智能化的案件要点提取、量刑辅助及类案推送服务，提升司法效率与公正性。
        </Paragraph>
        <div className="flex gap-4 mt-4">
          <Button 
            type="primary" 
            size="large" 
            className="h-12 px-8 text-lg bg-blue-600 hover:bg-blue-500"
            icon={<ArrowRight size={20} />}
            iconPosition="end"
            onClick={() => navigate('/analysis')}
          >
            立即开始分析
          </Button>
          <Button size="large" className="h-12 px-8 text-lg">
            了解更多
          </Button>
        </div>
      </div>

      {/* Features Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-4 md:px-12">
        <FeatureCard 
          icon={<FileSearch className="text-blue-600" size={32} />}
          title="智能要点提取"
          description="自动分析案情文本，快速提取关键法律事实与情节，生成结构化案情摘要。"
        />
        <FeatureCard 
          icon={<Scale className="text-purple-600" size={32} />}
          title="精准量刑辅助"
          description="基于海量判决文书数据，结合法律法规，提供科学、客观的量刑建议范围。"
        />
        <FeatureCard 
          icon={<Gavel className="text-orange-600" size={32} />}
          title="类案智能推送"
          description="通过语义匹配算法，精准推送相似历史案例，为判决提供有力参考。"
        />
      </div>
    </div>
  );
};

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string }> = ({ icon, title, description }) => (
  <Card className="hover:shadow-lg transition-shadow duration-300 border-gray-100 h-full">
    <div className="flex flex-col gap-4">
      <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center mb-2">
        {icon}
      </div>
      <Title level={4} style={{ margin: 0 }}>{title}</Title>
      <Paragraph className="text-gray-500 mb-0">
        {description}
      </Paragraph>
    </div>
  </Card>
);

export default Home;
