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
  Empty,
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
import {
  analyzeCasesWithFile,
  analyzeExtractWithFile,
  analyzeLegalWithFile,
  saveHistoryRecord,
} from '../services/api';
import type { AnalysisResult } from '../services/api';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Dragger } = Upload;

const Analysis: React.FC = () => {
  const [initialLoading, setInitialLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState('1');
  const [caseText, setCaseText] = useState('被告人张三于2025年1月1日在北京市朝阳区某商场盗窃他人财物，涉案金额共计人民币5000元。被告人归案后如实供述自己的罪行，系坦白。被告人已退赔被害人全部损失并取得谅解。');
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [sectionLoading, setSectionLoading] = useState({ legal: false, cases: false });

  const handleAnalyze = async () => {
    if (!caseText.trim() && fileList.length === 0) {
      message.warning('请输入案情描述或上传案卷文件');
      return;
    }
    setIsAnalyzing(true);
    setInitialLoading(true);
    setSectionLoading({ legal: false, cases: false });
    setResult(null);
    setStatusMsg('正在提取案件要素...');

    try {
      const file = fileList[0]?.originFileObj as File | undefined;
      const fileName = file?.name || null;

      const extractRes = await analyzeExtractWithFile(caseText, file);
      setResult({
        points: extractRes.result.points,
        legalBasis: [],
        similarCases: [],
      });
      setInitialLoading(false);
      setSectionLoading({ legal: true, cases: true });
      setStatusMsg('要素提取完成，正在补充法条判断与类案推送...');

      const legalTask = analyzeLegalWithFile(caseText, file)
        .then((res) => {
          setResult((prev) => {
            if (!prev) return prev;
            return { ...prev, legalBasis: res.result.legalBasis };
          });
          return res;
        })
        .catch((err: any) => {
          message.warning(err.message || '法条判断暂时失败');
          return null;
        })
        .finally(() => {
          setSectionLoading((prev) => ({ ...prev, legal: false }));
        });

      const casesTask = analyzeCasesWithFile(caseText, file)
        .then((res) => {
          setResult((prev) => {
            if (!prev) return prev;
            return { ...prev, similarCases: res.result.similarCases };
          });
          return res;
        })
        .catch((err: any) => {
          message.warning(err.message || '类案推送暂时失败');
          return null;
        })
        .finally(() => {
          setSectionLoading((prev) => ({ ...prev, cases: false }));
        });

      const [legalRes, casesRes] = await Promise.all([legalTask, casesTask]);

      const merged: AnalysisResult = {
        points: extractRes.result.points,
        legalBasis: legalRes?.result.legalBasis ?? [],
        similarCases: casesRes?.result.similarCases ?? [],
      };

      setResult(merged);
      if (legalRes && casesRes) {
        await saveHistoryRecord(caseText, fileName, merged);
        message.success('分析完成');
      } else {
        message.warning('已返回部分结果，可稍后重试未完成模块');
      }

      setActiveTab('1');
    } catch (err: any) {
      message.error(err.message || '分析失败，请检查后端服务是否启动');
      setInitialLoading(false);
    } finally {
      setIsAnalyzing(false);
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
        <Card
          title={<span style={{ color: 'var(--law-dark)', fontWeight: 600 }}>案情录入</span>}
          className="shadow-sm"
          bordered={false}
          style={{
            borderTop: '3px solid var(--law-gold)',
            background: '#ffffff',
          }}
        >
          <div className="flex flex-col gap-4">
            <Alert
              message="支持上传起诉书、庭审笔录等法律文书，或直接输入案情描述。"
              type="info"
              showIcon
              className="mb-2"
              style={{
                background: 'rgba(157,87,17,0.04)',
                borderColor: 'rgba(157,87,17,0.12)',
              }}
            />

            <Dragger {...uploadProps} className="bg-gray-50 border-dashed border-2 border-gray-200 hover:border-blue-500"
              style={{
                background: 'var(--law-card)',
                borderColor: 'var(--law-border)',
              }}
            >
              <p className="ant-upload-drag-icon">
                <Inbox style={{ color: 'var(--law-gold)' }} className="mx-auto" size={32} />
              </p>
              <p className="ant-upload-text" style={{ color: 'var(--law-text)' }}>点击或拖拽文件到此区域上传</p>
              <p className="ant-upload-hint">支持 PDF, Word, TXT 格式（将随分析请求一并发送）</p>
            </Dragger>

            <div className="relative">
              <div className="absolute top-0 left-0 w-full h-full pointer-events-none border border-gray-200 rounded-lg"></div>
              <TextArea
                rows={8}
                placeholder="或者在此处直接输入案情描述..."
                className="resize-none"
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  borderColor: 'var(--law-border)',
                  background: 'var(--law-bg)',
                }}
                value={caseText}
                onChange={(e) => setCaseText(e.target.value)}
              />
            </div>

            <Button
              type="primary"
              size="large"
              icon={<Sparkles size={18} />}
              loading={isAnalyzing}
              onClick={handleAnalyze}
              className="mt-2 h-12 law-btn-primary"
              block
            >
              {isAnalyzing ? '正在分析案情...' : '开始智能分析'}
            </Button>
          </div>
        </Card>
      </div>

      {/* Right Column: Results */}
      <div className="lg:col-span-7">
        {initialLoading ? (
          <Card
            className="h-full flex items-center justify-center min-h-[500px]"
            bordered={false}
            style={{
              background: '#ffffff',
              borderTop: '3px solid var(--law-gold)',
            }}
          >
            <div className="text-center">
              <Spin size="large" />
              <p className="mt-4" style={{ color: 'var(--law-muted)' }}>{statusMsg || '正在分析中...'}</p>
            </div>
          </Card>
        ) : result ? (
          <Card
            className="h-full shadow-sm"
            bordered={false}
            style={{
              background: '#ffffff',
              borderTop: '3px solid var(--law-gold)',
            }}
            bodyStyle={{ padding: 0 }}
          >
            {isAnalyzing && (
              <Alert
                message={statusMsg || '正在补充分析结果...'}
                type="info"
                showIcon
                className="m-4"
                style={{
                  background: 'rgba(157,87,17,0.04)',
                  borderColor: 'rgba(157,87,17,0.12)',
                }}
              />
            )}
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
                      <Title level={4} className="mb-4" style={{ color: 'var(--law-dark)' }}>案件要素提取</Title>
                      <List
                        dataSource={result.points}
                        renderItem={(item) => (
                          <List.Item className="border-b border-gray-100 py-3">
                            <div className="flex gap-3 items-start">
                              <Tag
                                color={item.type === 'fact' ? 'gold' : '#5c3a2e'}
                                className="mt-1"
                              >
                                {item.type === 'fact' ? '事实' : '情节'}
                              </Tag>
                              <Text className="text-base" style={{ color: 'var(--law-text)' }}>{item.content}</Text>
                            </div>
                          </List.Item>
                        )}
                      />
                    </div>
                  ),
                },
                {
                  key: '2',
                  label: <span className="flex items-center gap-2"><Scale size={16}/> 法条判断</span>,
                  children: (
                    <div className="p-6 animate-fade-in">
                      {sectionLoading.legal && result.legalBasis.length === 0 && (
                        <div className="py-8 text-center">
                          <Spin />
                          <div className="text-gray-500 mt-2">法条判断处理中...</div>
                        </div>
                      )}
                      {!sectionLoading.legal && result.legalBasis.length === 0 && (
                        <Empty description="暂无法条判断结果" />
                      )}
                      <Title level={5} className="mb-3" style={{ color: 'var(--law-dark)' }}>相关法条</Title>
                      <div className="flex flex-col gap-3">
                        {result.legalBasis.map((item, idx) => (
                          <div key={idx} className="law-article-card">
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              marginBottom: 8,
                              paddingBottom: 8,
                              borderBottom: '1px solid var(--law-border)',
                            }}>
                              <Gavel size={14} style={{ color: 'var(--law-gold)', flexShrink: 0 }} />
                              <Text strong style={{ fontSize: 14, color: 'var(--law-gold)' }}>{item.title}</Text>
                            </div>
                            <Text style={{ color: 'var(--law-muted)', fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{item.content}</Text>
                            <div style={{ marginTop: 8, fontSize: 13, color: 'var(--law-muted)' }}>
                              <span style={{ fontWeight: 500, color: 'var(--law-text)' }}>关联理由：</span>{item.reason}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ),
                },
                {
                  key: '3',
                  label: <span className="flex items-center gap-2"><Gavel size={16}/> 类案推送</span>,
                  children: (
                    <div className="p-6 animate-fade-in">
                      {sectionLoading.cases && result.similarCases.length === 0 && (
                        <div className="py-8 text-center">
                          <Spin />
                          <div className="text-gray-500 mt-2">类案推送处理中...</div>
                        </div>
                      )}
                      {!sectionLoading.cases && result.similarCases.length === 0 && (
                        <Empty description="暂无类案推送结果" />
                      )}
                      <List
                        itemLayout="vertical"
                        dataSource={result.similarCases}
                        renderItem={(item) => (
                          <List.Item className="law-case-card mb-4">
                            <div className="mb-2">
                              <Title level={5} style={{ margin: 0, color: 'var(--law-gold)' }}>{item.caseName}</Title>
                            </div>
                            <div
                              style={{
                                background: '#ffffff',
                                padding: 12,
                                borderRadius: 6,
                                border: '1px solid var(--law-border)',
                                fontSize: 13,
                                color: 'var(--law-muted)',
                              }}
                            >
                              <div className="mb-1"><span style={{ fontWeight: 500, color: 'var(--law-text)' }}>裁判机关：</span>{item.court}</div>
                              <div className="mb-1"><span style={{ fontWeight: 500, color: 'var(--law-text)' }}>案号：</span>{item.caseNo}</div>
                              <div><span style={{ fontWeight: 500, color: 'var(--law-text)' }}>裁判日期：</span>{item.judgmentDate}</div>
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
          <Card
            className="h-full flex items-center justify-center min-h-[500px]"
            bordered={false}
            style={{
              background: 'linear-gradient(135deg, #ffffff 0%, #faf8f5 100%)',
              borderTop: '3px solid var(--law-gold)',
            }}
          >
            <div className="text-center max-w-md">
              <div
                className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{
                  background: 'linear-gradient(135deg, rgba(157,87,17,0.08) 0%, rgba(57,37,33,0.04) 100%)',
                }}
              >
                <Scale style={{ color: '#d4a76a' }} size={48} />
              </div>
              <Title level={3} style={{ color: 'var(--law-dark)' }}>等待分析</Title>
              <Paragraph style={{ color: 'var(--law-muted)' }}>
                请在左侧输入案情或上传案卷文件，点击"开始智能分析"获取要素提取、法条判断与类案推送结果。
              </Paragraph>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Analysis;
