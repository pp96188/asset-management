import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Button, Card, Space, Tag, Input, Select, Modal, message, Drawer, Form, Tooltip } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, ExportOutlined, ImportOutlined, QrcodeOutlined } from '@ant-design/icons'
import { assetApi, categoryApi, userApi } from '../../api'

interface Asset {
  id: number
  asset_code: string
  name: string
  brand: string
  model: string
  serial_number: string
  mac_address: string
  status: string
  department_id: number
  user_id: number
  location: string
  created_at: string
}

interface Category {
  id: number
  name: string
}

interface User {
  id: number
  real_name: string
  username: string
}

const AssetList = () => {
  const navigate = useNavigate()
  const [assets, setAssets] = useState<Asset[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [searchName, setSearchName] = useState('')
  const [searchCategory, setSearchCategory] = useState<number | undefined>()
  const [searchStatus, setSearchStatus] = useState<string | undefined>()

  // 领用弹窗
  const [distributeVisible, setDistributeVisible] = useState(false)
  const [currentAsset, setCurrentAsset] = useState<Asset | null>(null)
  const [distributeForm] = Form.useForm()

  useEffect(() => {
    loadCategories()
    loadUsers()
    loadAssets()
  }, [page, pageSize])

  const loadCategories = async () => {
    try {
      const data = await categoryApi.getCategories()
      setCategories(data)
    } catch (error) {
      console.error('加载分类失败')
    }
  }

  const loadUsers = async () => {
    try {
      const data = await userApi.getUsers()
      setUsers(data)
    } catch (error) {
      console.error('加载用户失败')
    }
  }

  const loadAssets = async () => {
    setLoading(true)
    try {
      const data = await assetApi.getAssets({
        page,
        page_size: pageSize,
        name: searchName || undefined,
        category_id: searchCategory,
        status: searchStatus,
      })
      setAssets(data.items)
      setTotal(data.total)
    } catch (error) {
      message.error('加载资产列表失败')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = (id: number) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除该资产吗？',
      onOk: async () => {
        try {
          await assetApi.deleteAsset(id)
          message.success('删除成功')
          loadAssets()
        } catch (error) {
          message.error('删除失败')
        }
      },
    })
  }

  const handleDistribute = (record: Asset) => {
    setCurrentAsset(record)
    distributeForm.resetFields()
    setDistributeVisible(true)
  }

  const handleDistributeOk = async () => {
    try {
      const values = await distributeForm.validateFields()
      await assetApi.distribute(currentAsset!.id, values)
      message.success('资产领用成功')
      setDistributeVisible(false)
      loadAssets()
    } catch (error: any) {
      if (error.response?.data?.detail) {
        message.error(error.response.data.detail)
      }
    }
  }

  const handleReturn = (record: Asset) => {
    Modal.confirm({
      title: '确认归还',
      content: `确定要收回「${record.name}」吗？`,
      onOk: async () => {
        try {
          await assetApi.returnAsset(record.id)
          message.success('资产已归还')
          loadAssets()
        } catch (error: any) {
          message.error(error.response?.data?.detail || '归还失败')
        }
      },
    })
  }

  // 显示扫码信息
  const showScanInfo = (record: Asset) => {
    const host = window.location.origin
    const scanUrl = `${host}/scan?sn=${record.asset_code}&id=${record.id}`
    Modal.info({
      title: '扫码采集',
      width: 400,
      content: (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div style={{
            width: 200,
            height: 200,
            margin: '0 auto 16px',
            background: '#f0f0f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 8,
            fontSize: 12,
            color: '#999',
            padding: 16,
            wordBreak: 'break-all',
          }}>
            <div>
              <div style={{ fontSize: 14, marginBottom: 8 }}>📱 手机扫码采集</div>
              <div>请在手机浏览器中打开:</div>
              <div style={{ color: '#0066ff', marginTop: 4 }}>{scanUrl}</div>
            </div>
          </div>
          <div style={{ color: '#666', marginBottom: 8 }}>
            用手机打开上方链接，自动采集设备信息
          </div>
          <div style={{ color: '#999', fontSize: 12 }}>
            SN 码: {record.asset_code}
          </div>
        </div>
      ),
    })
  }

  const statusColors: Record<string, string> = {
    '在用': 'green',
    '闲置': 'default',
    '维修中': 'orange',
    '已报废': 'red',
    '已丢失': 'volcano',
  }

  const columns = [
    {
      title: '资产编码',
      dataIndex: 'asset_code',
      key: 'asset_code',
      width: 140,
    },
    {
      title: '资产名称',
      dataIndex: 'name',
      key: 'name',
      width: 120,
    },
    {
      title: 'SN 码',
      dataIndex: 'serial_number',
      key: 'serial_number',
      width: 140,
      render: (text: string) => text || <span style={{ color: '#ccc' }}>-</span>,
    },
    {
      title: '品牌',
      dataIndex: 'brand',
      key: 'brand',
      width: 80,
      render: (text: string) => text || '-',
    },
    {
      title: '型号',
      dataIndex: 'model',
      key: 'model',
      width: 100,
      render: (text: string) => text || '-',
    },
    {
      title: 'MAC 地址',
      dataIndex: 'mac_address',
      key: 'mac_address',
      width: 140,
      render: (text: string) => text || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: string) => (
        <Tag color={statusColors[status] || 'default'}>{status}</Tag>
      ),
    },
    {
      title: '存放位置',
      dataIndex: 'location',
      key: 'location',
      width: 100,
      render: (text: string) => text || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (text: string) => new Date(text).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 280,
      render: (_: any, record: Asset) => (
        <Space size={4}>
          <Tooltip title="扫码采集设备信息">
            <Button
              type="link"
              size="small"
              icon={<QrcodeOutlined />}
              onClick={() => showScanInfo(record)}
            >
              扫码
            </Button>
          </Tooltip>
          {record.status === '闲置' && (
            <Button
              type="link"
              size="small"
              icon={<ExportOutlined />}
              onClick={() => handleDistribute(record)}
            >
              领用
            </Button>
          )}
          {record.status === '在用' && (
            <Button
              type="link"
              size="small"
              icon={<ImportOutlined />}
              onClick={() => handleReturn(record)}
            >
              归还
            </Button>
          )}
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => navigate(`/assets/edit/${record.id}`)}
          >
            编辑
          </Button>
          <Button
            type="link"
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record.id)}
          >
            删除
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h2>资产管理</h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/assets/create')}
        >
          新增资产
        </Button>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            placeholder="资产名称"
            prefix={<SearchOutlined />}
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            onPressEnter={loadAssets}
            style={{ width: 200 }}
          />
          <Select
            placeholder="选择分类"
            value={searchCategory}
            onChange={setSearchCategory}
            allowClear
            style={{ width: 150 }}
            options={categories.map((c) => ({ label: c.name, value: c.id }))}
          />
          <Select
            placeholder="选择状态"
            value={searchStatus}
            onChange={setSearchStatus}
            allowClear
            style={{ width: 120 }}
            options={[
              { label: '在用', value: '在用' },
              { label: '闲置', value: '闲置' },
              { label: '维修中', value: '维修中' },
              { label: '已报废', value: '已报废' },
            ]}
          />
          <Button type="primary" onClick={loadAssets}>
            搜索
          </Button>
        </Space>
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={assets}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            pageSize: pageSize,
            total: total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (p, ps) => {
              setPage(p)
              setPageSize(ps)
            },
          }}
        />
      </Card>

      {/* 领用弹窗 */}
      <Drawer
        title={`资产领用 - ${currentAsset?.name}`}
        open={distributeVisible}
        onClose={() => setDistributeVisible(false)}
        width={400}
        extra={
          <Button type="primary" onClick={handleDistributeOk}>
            确认领用
          </Button>
        }
      >
        <Form form={distributeForm} layout="vertical">
          <Form.Item
            name="user_id"
            label="领用人"
            rules={[{ required: true, message: '请选择领用人' }]}
          >
            <Select
              placeholder="选择领用人"
              showSearch
              filterOption={(input, option) =>
                (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())
              }
              options={users.map((u) => ({
                label: u.real_name,
                value: u.id,
              }))}
            />
          </Form.Item>
          <Form.Item name="location" label="存放位置">
            <Input placeholder="例如: 3楼研发部A区" />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} placeholder="备注信息" />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  )
}

export default AssetList
