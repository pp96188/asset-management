import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card, Button, Result, Spin, List, Tag, message } from 'antd'
import { CheckCircleOutlined, MobileOutlined, DesktopOutlined, GlobalOutlined } from '@ant-design/icons'
import { assetApi } from '../../api'

const ScanCollect = () => {
  const [searchParams] = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [deviceInfo, setDeviceInfo] = useState<any>(null)
  const [result, setResult] = useState<any>(null)

  const snCode = searchParams.get('sn') || ''
  const assetId = searchParams.get('id') || ''

  useEffect(() => {
    collectDeviceInfo()
  }, [])

  const collectDeviceInfo = () => {
    const ua = navigator.userAgent
    const info: any = {
      type: 'unknown',
      os: 'unknown',
      brand: '',
      model: '',
      screen: `${screen.width} x ${screen.height}`,
      language: navigator.language || navigator.userLanguage,
      cpuCores: navigator.hardwareConcurrency || 'unknown',
      browser: ua,
    }

    // 检测设备类型
    if (/Android/i.test(ua)) {
      info.type = 'Android 手机'
      const match = ua.match(/Android\s+([\d.]+)/)
      info.os = `Android ${match ? match[1] : ''}`
      const brandMatch = ua.match(/;\s*([^;]+)\s*Build/)
      info.model = brandMatch ? brandMatch[1].trim() : ''
      const brands = ['Samsung', 'Huawei', 'Xiaomi', 'OPPO', 'vivo', 'OnePlus', 'Google', 'Realme', 'Honor']
      for (const brand of brands) {
        if (ua.includes(brand)) { info.brand = brand; break }
      }
    } else if (/iPhone|iPad/i.test(ua)) {
      info.type = /iPad/i.test(ua) ? 'iPad' : 'iPhone'
      info.brand = 'Apple'
      const match = ua.match(/OS\s+([\d_]+)/)
      info.os = match ? `iOS ${match[1].replace(/_/g, '.')}` : 'iOS'
      info.model = info.type
    } else if (/Mac/i.test(ua)) {
      info.type = 'Mac'
      info.brand = 'Apple'
      info.os = 'macOS'
    } else if (/Windows/i.test(ua)) {
      info.type = 'Windows 电脑'
      const match = ua.match(/Windows NT\s+([\d.]+)/)
      info.os = match ? `Windows ${match[1]}` : 'Windows'
    } else if (/Linux/i.test(ua)) {
      info.type = 'Linux 电脑'
      info.os = 'Linux'
    }

    if (navigator.connection) {
      info.network = navigator.connection.effectiveType || ''
    }
    if (navigator.deviceMemory) {
      info.memory = `${navigator.deviceMemory}GB`
    }

    setDeviceInfo(info)
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const payload = {
        asset_code: snCode,
        name: `${deviceInfo.brand || ''} ${deviceInfo.model || deviceInfo.type}`.trim(),
        brand: deviceInfo.brand,
        model: deviceInfo.model,
        os: deviceInfo.os,
        cpu: deviceInfo.cpuCores !== 'unknown' ? `${deviceInfo.cpuCores}核` : '',
        memory: deviceInfo.memory || '',
        serial_number: '',
        other_config: JSON.stringify({
          type: deviceInfo.type,
          screen: deviceInfo.screen,
          language: deviceInfo.language,
          network: deviceInfo.network,
          browser: deviceInfo.browser,
        }),
      }

      const response = await fetch('/api/v1/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await response.json()
      if (data.error) {
        message.error(data.error)
      } else {
        setResult(data)
        setSubmitted(true)
      }
    } catch (e) {
      message.error('上报失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  if (submitted && result) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0e27 0%, #1a1a3e 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
        <Card style={{ width: '100%', maxWidth: 400, borderRadius: 16, textAlign: 'center' }}>
          <Result
            status="success"
            icon={<CheckCircleOutlined style={{ color: '#00c853' }} />}
            title="设备信息上报成功！"
            subTitle={
              <div>
                <p>资产编号: {result.asset_code}</p>
                <p>资产 ID: {result.asset_id}</p>
              </div>
            }
          />
        </Card>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0e27 0%, #1a1a3e 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}>
      <Card
        style={{ width: '100%', maxWidth: 400, borderRadius: 16 }}
        title={
          <div style={{ textAlign: 'center' }}>
            <MobileOutlined style={{ fontSize: 24, color: '#0066ff', marginBottom: 8 }} />
            <div>设备信息采集</div>
          </div>
        }
      >
        {snCode && (
          <div style={{ textAlign: 'center', marginBottom: 16, padding: 12, background: '#f6f8fa', borderRadius: 8 }}>
            <div style={{ color: '#666', fontSize: 12 }}>资产编号</div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>{snCode}</div>
          </div>
        )}

        {deviceInfo && (
          <List
            size="small"
            dataSource={[
              { label: '设备类型', value: deviceInfo.type },
              { label: '品牌', value: deviceInfo.brand || '未知' },
              { label: '型号', value: deviceInfo.model || '未知' },
              { label: '操作系统', value: deviceInfo.os },
              { label: '屏幕', value: deviceInfo.screen },
              { label: 'CPU 核心', value: deviceInfo.cpuCores },
              { label: '内存', value: deviceInfo.memory || '未知' },
              { label: '语言', value: deviceInfo.language },
            ].filter(item => item.value && item.value !== 'unknown')}
            renderItem={(item) => (
              <List.Item style={{ padding: '8px 0' }}>
                <span style={{ color: '#666' }}>{item.label}</span>
                <Tag style={{ marginLeft: 8 }}>{item.value}</Tag>
              </List.Item>
            )}
          />
        )}

        <Button
          type="primary"
          block
          size="large"
          loading={loading}
          onClick={handleSubmit}
          style={{
            marginTop: 16,
            height: 48,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #0066ff, #00d4ff)',
          }}
        >
          一键上报设备信息
        </Button>
      </Card>
    </div>
  )
}

export default ScanCollect
