import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, Form, Input, Select, DatePicker, InputNumber, Button, Space, message, Tabs, Modal, Spin } from 'antd'
import { SaveOutlined, ArrowLeftOutlined, MobileOutlined, EditOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { assetApi, categoryApi, departmentApi, userApi } from '../../api'

interface Category { id: number; name: string; parent_id?: number }
interface Department { id: number; name: string }
interface User { id: number; username: string; real_name: string }

const AssetForm = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [mainCategories, setMainCategories] = useState<Category[]>([])
  const [subCategories, setSubCategories] = useState<Category[]>([])
  const [selectedMainCategory, setSelectedMainCategory] = useState<number | null>(null)

  // 手机扫码相关
  const [mobileScanVisible, setMobileScanVisible] = useState(false)
  const [sessionId, setSessionId] = useState('')
  const [scanWaiting, setScanWaiting] = useState(false)
  const pollingRef = useRef<any>(null)

  useEffect(() => {
    loadCategories()
    loadDepartments()
    loadUsers()
    if (id) loadAsset(parseInt(id))
    return () => { if (pollingRef.current) clearInterval(pollingRef.current) }
  }, [id])

  useEffect(() => {
    if (selectedMainCategory) {
      setSubCategories(categories.filter((c) => c.parent_id === selectedMainCategory))
    } else {
      setSubCategories([])
    }
  }, [selectedMainCategory, categories])

  const loadCategories = async () => {
    try {
      const data = await categoryApi.getCategories()
      setCategories(data)
      setMainCategories(data.filter((c: Category) => !c.parent_id))
    } catch (e) { }
  }

  const loadDepartments = async () => {
    try { setDepartments(await departmentApi.getDepartments()) } catch (e) { }
  }

  const loadUsers = async () => {
    try { setUsers(await userApi.getUsers()) } catch (e) { }
  }

  const loadAsset = async (assetId: number) => {
    try {
      const data = await assetApi.getAsset(assetId)
      form.setFieldsValue({
        ...data,
        purchase_date: data.purchase_date ? dayjs(data.purchase_date) : null,
        warranty_date: data.warranty_date ? dayjs(data.warranty_date) : null,
      })
      if (data.category_id) {
        const cat = categories.find((c) => c.id === data.category_id)
        if (cat?.parent_id) {
          setSelectedMainCategory(cat.parent_id)
          setTimeout(() => form.setFieldsValue({ category_id: data.category_id }), 100)
        }
      }
    } catch (e) { message.error('加载资产信息失败') }
  }

  const onFinish = async (values: any) => {
    setLoading(true)
    try {
      const data = {
        ...values,
        purchase_date: values.purchase_date?.format('YYYY-MM-DD'),
        warranty_date: values.warranty_date?.format('YYYY-MM-DD'),
      }
      if (id) {
        await assetApi.updateAsset(parseInt(id), data)
        message.success('更新成功')
      } else {
        await assetApi.createAsset(data)
        message.success('创建成功')
      }
      navigate('/assets')
    } catch (e: any) {
      message.error(e.response?.data?.detail || '操作失败')
    } finally {
      setLoading(false)
    }
  }

  // ========== 手机扫码功能 ==========
  const openMobileScan = async () => {
    try {
      const res = await fetch('/api/v1/scan/create', { method: 'POST' })
      const data = await res.json()
      setSessionId(data.session_id)
      setMobileScanVisible(true)
      setScanWaiting(true)
      startPolling(data.session_id)
    } catch (e) {
      message.error('创建扫码会话失败')
    }
  }

  const startPolling = (sid: string) => {
    if (pollingRef.current) clearInterval(pollingRef.current)
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/scan/status/${sid}`)
        const data = await res.json()
        if (data.status === 'scanned' && data.sn_code) {
          // 手机扫码成功，填入 SN
          form.setFieldsValue({ serial_number: data.sn_code })
          message.success(`手机扫码成功: ${data.sn_code}`)
          setMobileScanVisible(false)
          setScanWaiting(false)
          clearInterval(pollingRef.current)
        }
      } catch (e) { }
    }, 1000)
  }

  const closeMobileScan = () => {
    setMobileScanVisible(false)
    setScanWaiting(false)
    if (pollingRef.current) clearInterval(pollingRef.current)
  }

  const getMobileScanUrl = () => {
    // 使用电脑的局域网 IP，手机才能访问到
    return `http://172.16.0.21:3000/mobile-scan?session=${sessionId}`
  }

  // 生成简单的 QR 码 URL（使用第三方免费 API）
  const getQRCodeUrl = (text: string) => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(text)}`
  }

  return (
    <div>
      <div className="page-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/assets')}>返回</Button>
          <h2>{id ? '编辑资产' : '新增资产'}</h2>
        </Space>
      </div>

      <Card>
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ status: '闲置' }}>
          <Tabs items={[
            {
              key: 'basic',
              label: '基本信息',
              children: (
                <>
                  <Form.Item name="asset_code" label="资产编码" rules={[{ required: true, message: '请输入资产编码' }]}>
                    <Input placeholder="例如: PC-202401-001" />
                  </Form.Item>
                  <Form.Item name="name" label="资产名称" rules={[{ required: true, message: '请输入资产名称' }]}>
                    <Input placeholder="例如: 研发部笔记本" />
                  </Form.Item>
                  <Form.Item name="category_id" label="资产分类">
                    <Space direction="vertical" style={{ width: '100%' }}>
                      <Select placeholder="选择大类" value={selectedMainCategory} onChange={setSelectedMainCategory} allowClear
                        options={mainCategories.map((c) => ({ label: c.name, value: c.id }))} />
                      <Select placeholder="选择子类"
                        options={subCategories.map((c) => ({ label: c.name, value: c.id }))} />
                    </Space>
                  </Form.Item>
                  <Form.Item name="brand" label="品牌">
                    <Input placeholder="例如: 联想、华为" />
                  </Form.Item>
                  <Form.Item name="model" label="型号">
                    <Input placeholder="例如: ThinkPad X1" />
                  </Form.Item>

                  {/* SN 码 - 支持手机扫码 */}
                  <Form.Item name="serial_number" label="序列号 (SN)">
                    <Input
                      placeholder="设备序列号"
                      addonAfter={
                        <Space size={4}>
                          <Button type="text" size="small" icon={<MobileOutlined />} onClick={openMobileScan} style={{ margin: -4 }}>
                            手机扫
                          </Button>
                          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => form.setFieldsValue({ serial_number: '' })} style={{ margin: -4 }}>
                          </Button>
                        </Space>
                      }
                    />
                  </Form.Item>

                  <Form.Item name="mac_address" label="MAC 地址">
                    <Input placeholder="例如: AA:BB:CC:DD:EE:FF" />
                  </Form.Item>
                  <Form.Item name="status" label="状态">
                    <Select options={[
                      { label: '在用', value: '在用' },
                      { label: '闲置', value: '闲置' },
                      { label: '维修中', value: '维修中' },
                      { label: '已报废', value: '已报废' },
                    ]} />
                  </Form.Item>
                </>
              ),
            },
            {
              key: 'purchase', label: '采购信息',
              children: (
                <>
                  <Form.Item name="purchase_date" label="购买日期"><DatePicker style={{ width: '100%' }} /></Form.Item>
                  <Form.Item name="purchase_price" label="购买价格(元)"><InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder="0.00" /></Form.Item>
                  <Form.Item name="warranty_date" label="保修到期日"><DatePicker style={{ width: '100%' }} /></Form.Item>
                </>
              ),
            },
            {
              key: 'use', label: '使用信息',
              children: (
                <>
                  <Form.Item name="department_id" label="使用部门">
                    <Select placeholder="选择部门" allowClear options={departments.map((d) => ({ label: d.name, value: d.id }))} />
                  </Form.Item>
                  <Form.Item name="user_id" label="使用人">
                    <Select placeholder="选择使用人" allowClear showSearch
                      filterOption={(input, option) => (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())}
                      options={users.map((u) => ({ label: u.real_name, value: u.id }))} />
                  </Form.Item>
                  <Form.Item name="location" label="存放位置"><Input placeholder="例如: 3楼研发部A区" /></Form.Item>
                  <Form.Item name="remark" label="备注"><Input.TextArea rows={3} placeholder="备注信息" /></Form.Item>
                </>
              ),
            },
            {
              key: 'config', label: '设备配置',
              children: (
                <>
                  <Form.Item name={['configuration', 'cpu']} label="CPU"><Input placeholder="例如: Intel Core i7-12700H" /></Form.Item>
                  <Form.Item name={['configuration', 'memory']} label="内存"><Input placeholder="例如: 16GB" /></Form.Item>
                  <Form.Item name={['configuration', 'storage']} label="存储"><Input placeholder="例如: 512GB SSD" /></Form.Item>
                  <Form.Item name={['configuration', 'os']} label="操作系统"><Input placeholder="例如: Windows 11" /></Form.Item>
                  <Form.Item name={['configuration', 'screen_size']} label="屏幕尺寸"><Input placeholder="例如: 14英寸" /></Form.Item>
                  <Form.Item name={['configuration', 'other_config']} label="其他配置"><Input.TextArea rows={3} placeholder="其他配置信息" /></Form.Item>
                </>
              ),
            },
          ]} />

          <Form.Item style={{ marginTop: 24 }}>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading} icon={<SaveOutlined />}>
                {id ? '保存修改' : '创建资产'}
              </Button>
              <Button onClick={() => navigate('/assets')}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      {/* 手机扫码弹窗 */}
      <Modal
        title="手机扫码录入 SN"
        open={mobileScanVisible}
        onCancel={closeMobileScan}
        footer={null}
        width={380}
      >
        {scanWaiting && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{ marginBottom: 16 }}>
              <img
                src={getQRCodeUrl(getMobileScanUrl())}
                alt="扫码链接"
                style={{ width: 200, height: 200, borderRadius: 8 }}
              />
            </div>
            <Spin size="small" />
            <div style={{ marginTop: 12, color: '#666', fontSize: 14 }}>
              📱 用手机扫描上方二维码
            </div>
            <div style={{ marginTop: 4, color: '#999', fontSize: 12 }}>
              手机打开后扫描设备条形码，SN 自动同步到此处
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default AssetForm
