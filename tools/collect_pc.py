"""
IT 资产管理系统 - 电脑端设备信息采集脚本
运行此脚本可自动采集当前电脑的硬件信息并上报到资产管理系统

使用方法:
    python collect_pc.py

需要安装的依赖:
    pip install requests psutil
"""

import platform
import socket
import uuid
import json
import subprocess
import sys

try:
    import requests
except ImportError:
    print("请先安装 requests: pip install requests")
    sys.exit(1)

try:
    import psutil
except ImportError:
    print("请先安装 psutil: pip install psutil")
    sys.exit(1)


# ========== 配置 ==========
# 修改为你的后端地址
API_BASE_URL = "http://localhost:8000"
# 如果需要登录认证，填入 token（可选）
AUTH_TOKEN = ""
# 资产编码（可选，留空则自动生成）
ASSET_CODE = ""
# ==========================


def get_mac_address():
    """获取 MAC 地址"""
    mac = uuid.getnode()
    return ":".join(("%012X" % mac)[i : i + 2] for i in range(0, 12, 2))


def get_serial_number():
    """获取设备序列号"""
    system = platform.system()
    try:
        if system == "Windows":
            result = subprocess.run(
                ["wmic", "bios", "get", "serialnumber"],
                capture_output=True,
                text=True,
                timeout=10,
            )
            lines = result.stdout.strip().split("\n")
            if len(lines) > 1:
                return lines[1].strip()
        elif system == "Darwin":  # macOS
            result = subprocess.run(
                ["ioreg", "-c", "IOPlatformExpertDevice", "-d", "2"],
                capture_output=True,
                text=True,
                timeout=10,
            )
            for line in result.stdout.split("\n"):
                if "IOPlatformSerialNumber" in line:
                    return line.split('"')[-2]
        elif system == "Linux":
            result = subprocess.run(
                ["cat", "/sys/class/dmi/id/product_serial"],
                capture_output=True,
                text=True,
                timeout=10,
            )
            return result.stdout.strip()
    except Exception:
        pass
    return ""


def get_system_info():
    """采集系统信息"""
    info = {}

    # 基本信息
    info["hostname"] = socket.gethostname()
    info["os"] = f"{platform.system()} {platform.release()} {platform.version()}"
    info["os_platform"] = platform.platform()
    info["architecture"] = platform.machine()
    info["processor"] = platform.processor()

    # MAC 地址
    info["mac_address"] = get_mac_address()

    # 序列号
    info["serial_number"] = get_serial_number()

    # CPU 信息
    info["cpu"] = f"{platform.processor()} ({psutil.cpu_count(logical=False)}核{psutil.cpu_count()}线程)"

    # 内存信息
    mem = psutil.virtual_memory()
    info["memory"] = f"{mem.total / (1024**3):.1f}GB"

    # 磁盘信息
    disks = []
    for part in psutil.disk_partitions():
        try:
            usage = psutil.disk_usage(part.mountpoint)
            disks.append(f"{part.device} {usage.total / (1024**3):.0f}GB")
        except Exception:
            pass
    info["storage"] = ", ".join(disks) if disks else "未知"

    # 获取品牌和型号（Windows）
    if platform.system() == "Windows":
        try:
            result = subprocess.run(
                ["wmic", "csproduct", "get", "name,vendor"],
                capture_output=True,
                text=True,
                timeout=10,
            )
            lines = result.stdout.strip().split("\n")
            if len(lines) > 1:
                parts = lines[1].strip().split("  ")
                parts = [p.strip() for p in parts if p.strip()]
                if len(parts) >= 2:
                    info["brand"] = parts[0]
                    info["model"] = parts[1]
                elif len(parts) == 1:
                    info["model"] = parts[0]
        except Exception:
            pass

    # 获取品牌和型号（macOS）
    elif platform.system() == "Darwin":
        try:
            result = subprocess.run(
                ["sysctl", "-n", "hw.model"],
                capture_output=True,
                text=True,
                timeout=10,
            )
            info["model"] = result.stdout.strip()
            info["brand"] = "Apple"
        except Exception:
            pass

    return info


def report_to_server(info):
    """上报设备信息到服务器"""
    url = f"{API_BASE_URL}/api/v1/collect"
    headers = {"Content-Type": "application/json"}

    if AUTH_TOKEN:
        headers["Authorization"] = f"Bearer {AUTH_TOKEN}"

    payload = {
        "name": info.get("hostname", ""),
        "brand": info.get("brand", ""),
        "model": info.get("model", ""),
        "serial_number": info.get("serial_number", ""),
        "mac_address": info.get("mac_address", ""),
        "asset_code": ASSET_CODE,
        "cpu": info.get("cpu", ""),
        "memory": info.get("memory", ""),
        "storage": info.get("storage", ""),
        "os": info.get("os", ""),
        "other_config": json.dumps(
            {
                "hostname": info.get("hostname"),
                "architecture": info.get("architecture"),
                "processor": info.get("processor"),
            },
            ensure_ascii=False,
        ),
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        if response.status_code == 200:
            result = response.json()
            print(f"\n✅ 上报成功！")
            print(f"   资产编号: {result.get('asset_code')}")
            print(f"   资产ID: {result.get('asset_id')}")
            return True
        else:
            print(f"\n❌ 上报失败: {response.status_code}")
            print(f"   {response.text}")
            return False
    except requests.exceptions.ConnectionError:
        print(f"\n❌ 无法连接到服务器 {API_BASE_URL}")
        print("   请确认后端服务已启动")
        return False
    except Exception as e:
        print(f"\n❌ 上报出错: {e}")
        return False


def main():
    print("=" * 50)
    print("IT 资产管理系统 - 设备信息采集")
    print("=" * 50)

    print("\n📡 正在采集设备信息...")
    info = get_system_info()

    print(f"\n📋 采集到的信息:")
    print(f"   主机名:     {info.get('hostname', '未知')}")
    print(f"   操作系统:   {info.get('os', '未知')}")
    print(f"   品牌:       {info.get('brand', '未知')}")
    print(f"   型号:       {info.get('model', '未知')}")
    print(f"   序列号:     {info.get('serial_number', '未知')}")
    print(f"   MAC 地址:   {info.get('mac_address', '未知')}")
    print(f"   CPU:        {info.get('cpu', '未知')}")
    print(f"   内存:       {info.get('memory', '未知')}")
    print(f"   硬盘:       {info.get('storage', '未知')}")

    print(f"\n🚀 正在上报到服务器...")
    success = report_to_server(info)

    if not success:
        print("\n💡 提示: 你可以将以上信息手动录入到资产管理系统中")


if __name__ == "__main__":
    main()
