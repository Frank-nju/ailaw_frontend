import React, { useEffect, useState, useCallback } from 'react';
import {
  Card,
  List,
  Typography,
  Button,
  Tag,
  Modal,
  Tabs,
  Spin,
  Empty,
  Popconfirm,
  message,
  Pagination,
} from 'antd';
import { FileText, Scale, Gavel, Trash2, Eye } from 'lucide-react';
import {
  fetchHistory,
  fetchHistoryDetail,
  deleteHistory,
} from '../services/api';
import type { HistoryItem, HistoryDetail } from '../services/api';

const { Title, Text, Paragraph } = Typography;

const History: React.FC = () => {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<HistoryDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const PAGE_SIZE = 10;

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const res = await fetchHistory(p, PAGE_SIZE);
      setItems(res.data);
      setTotal(res.total);
    } catch (err: any) {
      message.error(err.message || '加载历史记录失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(page); }, [page, load]);

  const handleView = async (id: string) => {
    setDetailLoading(true);
    setDetailOpen(true);
    try {
      const res = await fetchHistoryDetail(id);
      setDetail(res);
    } catch (err: any) {
      message.error(err.message || '加载详情失败');
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteHistory(id);
      message.success('已删除');
      load(page);
    } catch (err: any) {
      message.error(err.message || '删除失败');
    }
  };

  return (
    <div className="py-4">
      <Title level={3} className="mb-6" style={{ color: 'var(--law-dark)' }}>分析历史记录</Title>

      <Spin spinning={loading}>
        {items.length === 0 && !loading ? (
          <Card
            style={{
              background: 'linear-gradient(135deg, #ffffff 0%, #faf8f5 100%)',
              borderTop: '3px solid var(--law-gold)',
            }}
          >
            <Empty description="暂无历史记录，请前往「智能办案辅助」进行分析" />
          </Card>
        ) : (
          <>
            <List
              itemLayout="horizontal"
              dataSource={items}
              renderItem={(item) => (
                <Card
                  className="mb-3 law-card-glow"
                  bordered={false}
                  style={{
                    borderLeft: '3px solid var(--law-gold)',
                    background: 'linear-gradient(135deg, #ffffff 0%, #faf8f5 100%)',
                    boxShadow: '0 1px 6px rgba(57,37,33,0.06)',
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <FileText size={16} style={{ color: 'var(--law-gold)', flexShrink: 0 }} />
                        <Text strong className="truncate" style={{ color: 'var(--law-dark)' }}>
                          {item.case_text?.slice(0, 60) || '（无案情文本）'}
                          {(item.case_text?.length ?? 0) > 60 ? '...' : ''}
                        </Text>
                        {item.file_name && (
                          <Tag color="gold" className="shrink-0">{item.file_name}</Tag>
                        )}
                      </div>
                      <Text type="secondary" className="text-xs">
                        分析时间：{new Date(item.created_at).toLocaleString('zh-CN')}
                      </Text>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button
                        type="primary"
                        ghost
                        size="small"
                        icon={<Eye size={14} />}
                        onClick={() => handleView(item.id)}
                      >
                        查看详情
                      </Button>
                      <Popconfirm
                        title="确定删除此条记录？"
                        onConfirm={() => handleDelete(item.id)}
                        okText="删除"
                        cancelText="取消"
                        okButtonProps={{ danger: true }}
                      >
                        <Button
                          danger
                          ghost
                          size="small"
                          icon={<Trash2 size={14} />}
                        />
                      </Popconfirm>
                    </div>
                  </div>
                </Card>
              )}
            />
            <div className="flex justify-end mt-4">
              <Pagination
                current={page}
                total={total}
                pageSize={PAGE_SIZE}
                onChange={(p) => setPage(p)}
                showTotal={(t) => `共 ${t} 条记录`}
              />
            </div>
          </>
        )}
      </Spin>

      {/* 详情弹窗 */}
      <Modal
        title={<span style={{ color: 'var(--law-dark)' }}>分析结果详情</span>}
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={760}
        destroyOnClose
      >
        {detailLoading ? (
          <div className="text-center py-12"><Spin size="large" /></div>
        ) : detail ? (
          <div>
            <div
              className="rounded-lg p-3 mb-4"
              style={{
                background: 'var(--law-card)',
                borderLeft: '3px solid var(--law-gold)',
              }}
            >
              <Text type="secondary">案情摘要：</Text>
              <Paragraph className="mb-0 mt-1" style={{ color: 'var(--law-text)' }}>{detail.case_text}</Paragraph>
            </div>
            <Tabs
              type="card"
              items={[
                {
                  key: '1',
                  label: <span className="flex items-center gap-1"><FileText size={14} /> 要点</span>,
                  children: (
                    <List
                      dataSource={detail.result.points}
                      renderItem={(item) => (
                        <List.Item className="border-b border-gray-100 py-2">
                          <div className="flex gap-2 items-start">
                            <Tag color={item.type === 'fact' ? 'gold' : '#5c3a2e'} className="mt-0.5 shrink-0">
                              {item.type === 'fact' ? '事实' : '情节'}
                            </Tag>
                            <Text style={{ color: 'var(--law-text)' }}>{item.content}</Text>
                          </div>
                        </List.Item>
                      )}
                    />
                  ),
                },
                {
                  key: '2',
                  label: <span className="flex items-center gap-1"><Scale size={14} /> 法条</span>,
                  children: (
                    <div>
                      <div className="flex flex-col gap-2">
                        {detail.result.legalBasis.map((item, idx) => (
                          <div key={idx} className="law-article-card">
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              marginBottom: 6,
                              paddingBottom: 6,
                              borderBottom: '1px solid var(--law-border)',
                            }}>
                              <Gavel size={13} style={{ color: 'var(--law-gold)', flexShrink: 0 }} />
                              <Text strong style={{ fontSize: 12, color: 'var(--law-gold)' }}>{item.title}</Text>
                            </div>
                            <Text style={{ color: 'var(--law-muted)', fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{item.content}</Text>
                            <div className="mt-2" style={{ fontSize: 12, color: 'var(--law-muted)' }}>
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
                  label: <span className="flex items-center gap-1"><Gavel size={14} /> 类案</span>,
                  children: (
                    <List
                      dataSource={detail.result.similarCases}
                      renderItem={(item) => (
                        <List.Item className="law-case-card mb-3">
                          <div className="w-full">
                            <div className="mb-1">
                              <Text strong style={{ color: 'var(--law-gold)' }}>{item.caseName}</Text>
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--law-muted)', lineHeight: 1.8 }}>
                              <div><span style={{ fontWeight: 500, color: 'var(--law-text)' }}>裁判机关：</span>{item.court}</div>
                              <div><span style={{ fontWeight: 500, color: 'var(--law-text)' }}>案号：</span>{item.caseNo}</div>
                              <div><span style={{ fontWeight: 500, color: 'var(--law-text)' }}>裁判日期：</span>{item.judgmentDate}</div>
                            </div>
                          </div>
                        </List.Item>
                      )}
                    />
                  ),
                },
              ]}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default History;
