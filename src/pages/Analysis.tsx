import React, { useState } from 'react';
import { 
  Card, 
  Input, 
  Button, 
  Upload, 
  Typography, 
  Tabs, 
  Tag, 
  List, 
  Alert,
  Spin,
  message
} from 'antd';
import type { UploadFile } from 'antd';
import { 
  Inbox, 
  Sparkles, 
  FileText, 
  Scale, 
  Gavel
} from 'lucide-react';
import { analyzeCaseWithFile } from '../services/api';
import type { AnalysisResult } from '../services/api';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Dragger } = Upload;

const Analysis: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState('1');
  const [caseText, setCaseText] = useState('被告人张三于2025年1月1日在北京市朝阳区某商场盗窃他人财物，涉案金额共计人民币5000元。被告人归案后如实供述自己的罪行，系坦白。被告人已退赔被害人全部损失并取得谅解。');
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  const handleAnalyze = async () => {
    if (!caseText.trim() && fileList.length === 0) {
      message.warning('请输入案情描述或上传案卷文件');
      return;
    }
    setLoading(true);
    setResult(null);
    setStatusMsg('大模型正在阅读案卷并提取关键信息...');

    try {
      const file = fileList[0]?.originFileObj as File | undefined;
      const res = await analyzeCaseWithFile(caseText, file);
      setResult(res.result);
      setActiveTab('1');
      message.success('分析完成');
    } catch (err: any) {
      message.error(err.message || '分析失败，请检查后端服务是否启动');
    } finally {
      setLoading(false);
      setStatusMsg('');
    }
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    fileList,
    beforeUpload: (file: File) => {
      const allowed = ['application/pdf', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'];
      if (!allowed.includes(file.type)) {
        message.error('仅支持 PDF、Word、TXT 格式');
        return Upload.LIST_IGNORE;
      }
      return false; // 阻止自动上传，分析时一起发送
    },
    onChange({ fileList: newList }: { fileList: UploadFile[] }) {
      setFileList(newList.slice(-1)); // 只保留最新一个文件
    },
    onDrop(e: React.DragEvent) {
      console.log('Dropped files', e.dataTransfer.files);
    },
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
      {/* Left Column: Input */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        <Card title="案情录入" className="shadow-sm" bordered={false}>
          <div className="flex flex-col gap-4">
            <Alert 
              message="支持上传起诉书、庭审笔录等法律文书，或直接输入案情描述。" 
              type="info" 
              showIcon 
              className="mb-2"
            />
            
            <Dragger {...uploadProps} className="bg-gray-50 border-dashed border-2 border-gray-200 hover:border-blue-500">
              <p className="ant-upload-drag-icon">
                <Inbox className="text-blue-500 mx-auto" size={32} />
              </p>
              <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
              <p className="ant-upload-hint">支持 PDF, Word, TXT 格式（将随分析请求一并发送）</p>
            </Dragger>

            <div className="relative">
              <div className="absolute top-0 left-0 w-full h-full pointer-events-none border border-gray-200 rounded-lg"></div>
              <TextArea 
                rows={8} 
                placeholder="或者在此处直接输入案情描述..." 
                className="resize-none border-gray-200 hover:border-blue-400 focus:border-blue-500"
                style={{ padding: '12px', borderRadius: '8px' }}
                value={caseText}
                onChange={(e) => setCaseText(e.target.value)}
              />
            </div>

            <Button 
              type="primary" 
              size="large" 
              icon={<Sparkles size={18} />} 
              loading={loading}
              onClick={handleAnalyze}
              className="mt-2 h-12 bg-blue-600"
              block
            >
              {loading ? '正在分析案情...' : '开始智能分析'}
            </Button>
          </div>
        </Card>
      </div>

      {/* Right Column: Results */}
      <div className="lg:col-span-7">
        {loading ? (
          <Card className="h-full flex items-center justify-center min-h-[500px]" bordered={false}>
            <div className="text-center">
              <Spin size="large" />
              <p className="mt-4 text-gray-500">{statusMsg || '正在分析中...'}</p>
            </div>
          </Card>
        ) : result ? (
          <Card className="h-full shadow-sm" bordered={false} bodyStyle={{ padding: 0 }}>
            <Tabs 
              activeKey={activeTab} 
              onChange={setActiveTab}
              type="card"
              size="large"
              className="custom-tabs"
              items={[
                {
                  key: '1',
                  label: <span className="flex items-center gap-2"><FileText size={16}/> 要点提取</span>,
                  children: (
                    <div className="p-6 animate-fade-in">
                      <Title level={4} className="mb-4">关键法律事实</Title>
                      <List
                        dataSource={result.points}
                        renderItem={(item) => (
                          <List.Item className="border-b border-gray-100 py-3">
                            <div className="flex gap-3 items-start">
                              <Tag color={item.type === 'fact' ? 'blue' : 'green'} className="mt-1">
                                {item.type === 'fact' ? '事实' : '情节'}
                              </Tag>
                              <Text className="text-base text-gray-700">{item.content}</Text>
                            </div>
                          </List.Item>
                        )}
                      />
                    </div>
                  ),
                },
                {
                  key: '2',
                  label: <span className="flex items-center gap-2"><Scale size={16}/> 量刑辅助</span>,
                  children: (
                    <div className="p-6 animate-fade-in">
                      <div className="bg-blue-50 p-6 rounded-xl mb-6 border border-blue-100">
                        <Text type="secondary" className="block mb-2">AI 建议量刑范围</Text>
                        <Title level={2} style={{ margin: 0, color: '#1677ff' }}>
                          {result.sentencing.recommendation}
                        </Title>
                      </div>

                      <Title level={5} className="mb-3">量刑因子分析</Title>
                      <div className="flex flex-wrap gap-2 mb-6">
                        {result.sentencing.factors.map((factor, idx) => (
                          <Tag key={idx} color="geekblue" className="px-3 py-1 text-sm rounded-full">
                            {factor.name} : {factor.impact}
                          </Tag>
                        ))}
                      </div>

                      <Title level={5} className="mb-3">法律依据</Title>
                      <List
                        size="small"
                        dataSource={result.sentencing.basis}
                        renderItem={(item) => (
                          <List.Item>
                            <Text className="text-gray-600"><Gavel size={14} className="inline mr-2"/>{item}</Text>
                          </List.Item>
                        )}
                      />
                    </div>
                  ),
                },
                {
                  key: '3',
                  label: <span className="flex items-center gap-2"><Gavel size={16}/> 类案推送</span>,
                  children: (
                    <div className="p-6 animate-fade-in">
                      <List
                        itemLayout="vertical"
                        dataSource={result.cases}
                        renderItem={(item) => (
                          <List.Item className="bg-gray-50 mb-4 rounded-lg p-4 border border-gray-100 hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-2">
                              <Title level={5} style={{ margin: 0 }} className="text-blue-700">{item.title}</Title>
                              <Tag color="orange">相似度 {item.similarity}%</Tag>
                            </div>
                            <Text type="secondary" className="block mb-2 text-xs">{item.caseNo}</Text>
                            <div className="mb-2">
                              <Text strong>判决结果：</Text>
                              <Text>{item.result}</Text>
                            </div>
                            <div className="bg-white p-2 rounded border border-gray-100 text-sm text-gray-500">
                              <span className="font-medium text-gray-700">推荐理由：</span>{item.reason}
                            </div>
                          </List.Item>
                        )}
                      />
                    </div>
                  ),
                },
              ]}
            />
          </Card>
        ) : (
          <Card className="h-full flex items-center justify-center min-h-[500px]" bordered={false}>
            <div className="text-center max-w-md">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Scale className="text-gray-400" size={48} />
              </div>
              <Title level={3} className="text-gray-700">等待分析</Title>
              <Paragraph className="text-gray-500">
                请在左侧输入案情或上传案卷文件，点击“开始智能分析”获取辅助判决结果。
              </Paragraph>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Analysis;
