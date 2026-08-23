import { useState, useEffect } from 'react'
import { Table, Button, Card, Space, Modal, Form, Input, Select, message } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { departmentApi } from '../../api'

interface Department {
  id: number
  name: string
  parent_id?: number
  description?: string
  created_at: string
}

const DepartmentList = () => {
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingDept, setEditingDept] = useState<Department | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    loadDepartments()
  }, [])

  const loadDepartments = async () => {
    setLoading(true)
    try {
      const data = await departmentApi.getDepartments()
      setDepartments(data)
    } catch (error) {
      message.error('加载部门列表失败')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    setEditingDept(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (record: Department) => {
    setEditingDept(record)
    form.setFieldsValue(record)
    setModalVisible(true)
  }

  const handleDelete = (id: number) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除该部门吗？',
      onOk: async () => {
        try {
          await departmentApi.deleteDepartment(id)
          message.success('删除成功')
          loadDepartments()
        } catch (error) {
          message.error('删除失败')
        }
      },
    })
  }

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields()
      if (editingDept) {
        await departmentApi.updateDepartment(editingDept.id, values)
        message.success('更新成功')
      } else {
        await departmentApi.createDepartment(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      loadDepartments()
    } catch (error: any) {
      if (error.response?.data?.detail) {
        message.error(error.response.data.detail)
      }
    }
  }

  const getParentName = (parentId?: number) => {
    if (!parentId) return '-'
    const parent = departments.find((d) => d.id === parentId)
    return parent?.name || '-'
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: '部门名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
    },
    {
      title: '上级部门',
      dataIndex: 'parent_id',
      key: 'parent_id',
      width: 150,
      render: (parentId: number) => getParentName(parentId),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (text: string) => new Date(text).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: Department) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Button
            type="link"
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
        <h2>部门管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增部门
        </Button>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={departments}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Card>

      <Modal
        title={editingDept ? '编辑部门' : '新增部门'}
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={() => setModalVisible(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="部门名称"
            rules={[{ required: true, message: '请输入部门名称' }]}
          >
            <Input placeholder="请输入部门名称" />
          </Form.Item>

          <Form.Item name="parent_id" label="上级部门">
            <Select
              placeholder="选择上级部门(可选)"
              allowClear
              options={departments.map((d) => ({
                label: d.name,
                value: d.id,
              }))}
            />
          </Form.Item>

          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="部门描述" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default DepartmentList
