import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Result, Card, List, Tag, Spin, message } from 'antd'
import { CameraOutlined, CheckCircleOutlined } from '@ant-design/icons'

const MobileScan = () => {
  const [searchParams] = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [deviceInfo, setDeviceInfo] = useState<any>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const detectorRef = useRef<any>(null)
  const session_id = searchParams.get('session') || ''

  useEffect(() => {
    detectDevice()
    return () => stopCamera()
  }, [])

  const detectDevice = () => {
    const ua = navigator.userAgent
    const info: any = { type: 'unknown', os: '', brand: '', model: '', screen: `${screen.width}x${screen.height}` }
    if (/Android/i.test(ua)) {
      info.type = 'Android'; info.os = 'Android'
      const brands = ['Samsung', 'Huawei', 'Xiaomi', 'OPPO', 'vivo', 'OnePlus', 'Realme', 'Honor']
      for (const b of brands) { if (ua.includes(b)) { info.brand = b; break } }
    } else if (/iPhone|iPad/i.test(ua)) {
      info.type = 'iOS'; info.brand = 'Apple'; info.os = 'iOS'
    }
    info.cpuCores = navigator.hardwareConcurrency || ''
    info.memory = navigator.deviceMemory ? `${navigator.deviceMemory}GB` : ''
    setDeviceInfo(info)
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraActive(true)
      setScanning(true)

      // BarcodeDetector API
      if ('BarcodeDetector' in window) {
        const detector = new (window as any).BarcodeDetector({
          formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code']
        })
        detectorRef.current = detector
        scanLoop(detector)
      } else {
        message.warning('浏览器不支持自动识别，请手动输入 SN 码')
        setScanning(false)
      }
    } catch (err) {
      message.error('无法访问摄像头')
    }
  }

  const scanLoop = async (detector: any) => {
    if (!cameraActive && !videoRef.current) return
    try {
      const video = videoRef.current
      if (video && video.readyState >= 2) {
        const barcodes = await detector.detect(video)
        if (barcodes.length > 0) {
          const code = barcodes[0].rawValue
          handleSubmit(code)
          return
        }
      }
    } catch (e) { }
    if (cameraActive || videoRef.current) {
      requestAnimationFrame(() => scanLoop(detector))
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    setCameraActive(false)
    setScanning(false)
  }

  const handleSubmit = async (snCode: string) => {
    if (!session_id) {
      message.error('缺少会话参数')
      return
    }
    setLoading(true)
    stopCamera()
    try {
      const response = await fetch('/api/v1/scan/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id,
          sn_code: snCode,
          device_info: deviceInfo,
        }),
      })
      const data = await response.json()
      if (response.ok) {
        setSubmitted(true)
        message.success('扫码成功！')
      } else {
        message.error(data.detail || '提交失败')
      }
    } catch (e) {
      message.error('网络错误')
    } finally {
      setLoading(false)
    }
  }

  // 手动输入
  const [manualInput, setManualInput] = useState('')
  const handleManualSubmit = () => {
    if (manualInput.trim()) {
      handleSubmit(manualInput.trim())
    }
  }

  if (!session_id) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Result status="error" title="无效链接" subTitle="请从电脑端重新扫描二维码" />
      </div>
    )
  }

  if (submitted) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0e27, #1a1a3e)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
        <Card style={{ width: '100%', maxWidth: 400, borderRadius: 16 }}>
          <Result
            status="success"
            icon={<CheckCircleOutlined style={{ color: '#00c853' }} />}
            title="SN 码已同步到电脑！"
            subTitle="请回到电脑查看表单"
          />
        </Card>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0e27, #1a1a3e)',
      padding: 16,
    }}>
      <Card style={{ borderRadius: 16, maxWidth: 500, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <CameraOutlined style={{ fontSize: 28, color: '#0066ff' }} />
          <h2 style={{ margin: '8px 0 4px' }}>扫描设备 SN 码</h2>
          <p style={{ color: '#999', fontSize: 13 }}>对准设备上的条形码</p>
        </div>

        {/* 摄像头画面 */}
        <div style={{
          position: 'relative',
          width: '100%',
          height: 240,
          background: '#000',
          borderRadius: 12,
          overflow: 'hidden',
          marginBottom: 16,
        }}>
          <video
            ref={videoRef}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            playsInline
            muted
          />
          {scanning && (
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '80%',
              height: 60,
              border: '2px solid #00d4ff',
              borderRadius: 8,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)',
            }} />
          )}
          {!cameraActive && (
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.7)',
            }}>
              <Button
                type="primary"
                size="large"
                icon={<CameraOutlined />}
                onClick={startCamera}
                style={{ borderRadius: 10 }}
              >
                点击开启摄像头
              </Button>
            </div>
          )}
        </div>

        {scanning && (
          <div style={{ textAlign: 'center', color: '#00d4ff', marginBottom: 16 }}>
            正在扫描中...
          </div>
        )}

        {/* 分隔线 */}
        <div style={{ textAlign: 'center', color: '#ccc', margin: '16px 0', fontSize: 13 }}>
          ── 或手动输入 ──
        </div>

        {/* 手动输入 */}
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            placeholder="输入 SN 码"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyPress={(e) => { if (e.key === 'Enter') handleManualSubmit() }}
            style={{
              flex: 1,
              padding: '10px 14px',
              border: '1px solid #ddd',
              borderRadius: 8,
              fontSize: 16,
            }}
          />
          <Button
            type="primary"
            loading={loading}
            onClick={handleManualSubmit}
          >
            提交
          </Button>
        </div>
      </Card>
    </div>
  )
}

export default MobileScan
