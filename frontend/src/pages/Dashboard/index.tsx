import { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, Table, Tag, Empty } from 'antd'
import {
  DesktopOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  WarningOutlined,
  CloudServerOutlined,
} from '@ant-design/icons'
import { assetApi } from '../../api'

interface Stats {
  total_assets: number
  status_count: Record<string, number>
  category_count: Record<string, number>
  total_value: number
  expiring_warranty: number
}

const Dashboard = () => {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const data = await assetApi.getStats()
      setStats(data)
    } catch (error) {
      console.error('加载统计数据失败')
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: '资产总数',
      value: stats?.total_assets || 0,
      icon: <DesktopOutlined />,
      color: '#0066ff',
      gradient: 'linear-gradient(135deg, #0066ff, #00a8ff)',
    },
    {
      title: '在用资产',
      value: stats?.status_count['在用'] || 0,
      icon: <CheckCircleOutlined />,
      color: '#00c853',
      gradient: 'linear-gradient(135deg, #00c853, #69f0ae)',
    },
    {
      title: '闲置资产',
      value: stats?.status_count['闲置'] || 0,
      icon: <ClockCircleOutlined />,
      color: '#ff9100',
      gradient: 'linear-gradient(135deg, #ff9100, #ffcc02)',
    },
    {
      title: '即将过保',
      value: stats?.expiring_warranty || 0,
      icon: <WarningOutlined />,
      color: '#ff1744',
      gradient: 'linear-gradient(135deg, #ff1744, #ff6090)',
    },
  ]

  const categoryData = stats
    ? Object.entries(stats.category_count).map(([name, count]) => ({
        key: name,
        name,
        count,
      }))
    : []

  const categoryColumns = [
    {
      title: '设备类型',
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => (
        <span style={{ fontWeight: 500 }}>{name}</span>
      ),
    },
    {
      title: '数量',
      dataIndex: 'count',
      key: 'count',
      render: (count: number) => (
        <Tag color="blue" style={{ borderRadius: 8, padding: '2px 12px' }}>
          {count}
        </Tag>
      ),
    },
  ]

  return (
    <div>
      <h2 style={{ marginBottom: 24, fontSize: 20, fontWeight: 600, color: '#1a1a2e' }}>
        📊 数据概览
      </h2>

      <Row gutter={[16, 16]}>
        {statCards.map((card, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <Card
              loading={loading}
              className="stat-card"
              style={{ borderTop: `3px solid ${card.color}` }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ color: '#999', fontSize: 13, marginBottom: 8 }}>{card.title}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#1a1a2e' }}>
                    {card.value}
                  </div>
                </div>
                <div style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: card.gradient,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  color: '#fff',
                  boxShadow: `0 4px 15px ${card.color}33`,
                }}>
                  {card.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <span style={{ fontWeight: 600 }}>
                <CloudServerOutlined style={{ marginRight: 8, color: '#0066ff' }} />
                资产总价值
              </span>
            }
            loading={loading}
          >
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#0066ff' }}>
                ¥ {(stats?.total_value || 0).toLocaleString()}
              </div>
              <div style={{ color: '#999', marginTop: 8 }}>所有资产采购总价值</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={
              <span style={{ fontWeight: 600 }}>
                <CheckCircleOutlined style={{ marginRight: 8, color: '#0066ff' }} />
                资产状态分布
              </span>
            }
            loading={loading}
          >
            {stats?.status_count && Object.entries(stats.status_count).length > 0 ? (
              <div style={{ padding: '10px 0' }}>
                {Object.entries(stats.status_count).map(([status, count]) => {
                  const total = stats.total_assets || 1
                  const percent = Math.round((count / total) * 100)
                  const colors: Record<string, string> = {
                    '在用': '#00c853',
                    '闲置': '#ff9100',
                    '维修中': '#ff9100',
                    '已报废': '#ff1744',
                  }
                  return (
                    <div key={status} style={{ marginBottom: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontWeight: 500 }}>{status}</span>
                        <span style={{ color: '#999' }}>{count} 台 · {percent}%</span>
                      </div>
                      <div style={{ height: 8, background: '#f0f0f0', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{
                          width: `${percent}%`,
                          height: '100%',
                          background: colors[status] || '#0066ff',
                          borderRadius: 4,
                          transition: 'width 0.6s ease',
                        }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <Empty description="暂无数据" />
            )}
          </Card>
        </Col>
      </Row>

      <Card
        title={
          <span style={{ fontWeight: 600 }}>
            <DesktopOutlined style={{ marginRight: 8, color: '#0066ff' }} />
            设备类型统计
          </span>
        }
        style={{ marginTop: 16 }}
        loading={loading}
      >
        {categoryData.length > 0 ? (
          <Table
            columns={categoryColumns}
            dataSource={categoryData}
            pagination={false}
            size="small"
          />
        ) : (
          <Empty description="暂无数据" />
        )}
      </Card>
    </div>
  )
}

export default Dashboard
