# IT 资产管理系统 - 开发文档

## 目录

1. [项目概述](#1-项目概述)
2. [系统架构](#2-系统架构)
3. [环境搭建](#3-环境搭建)
4. [数据库设计](#4-数据库设计)
5. [后端开发](#5-后端开发)
6. [前端开发](#6-前端开发)
7. [API 接口文档](#7-api-接口文档)
8. [设备采集功能](#8-设备采集功能)
9. [手机扫码功能](#9-手机扫码功能)
10. [部署指南](#10-部署指南)
11. [Docker 容器部署](#11-docker-容器部署)
12. [GitHub 上传指南](#12-github-上传指南)
13. [常见问题](#13-常见问题)

---

## 1. 项目概述

### 1.1 项目定位

企业级 IT 设备资产管理系统，用于管理公司内部的电脑、手机、网络设备、打印设备等 IT 资产的全生命周期。

### 1.2 核心功能

| 功能模块 | 说明 |
|----------|------|
| 资产管理 | 资产的增删改查，支持 SN 码、MAC 地址、设备配置 |
| 资产流转 | 领用、归还、转移、报废全流程记录 |
| 设备采集 | 电脑脚本自动采集硬件信息并上报 |
| 手机扫码 | 扫描设备 SN 条形码，自动填入资产表单 |
| 分类管理 | 两级分类体系（大类→子类） |
| 用户管理 | 用户 CRUD、角色权限控制 |
| 部门管理 | 部门组织架构管理 |
| 数据统计 | 资产概览、状态分布、部门统计 |

### 1.3 技术选型

| 层级 | 技术 | 选型理由 |
|------|------|----------|
| 前端 | React 18 + TypeScript | 类型安全、生态成熟 |
| UI 库 | Ant Design 5 | 企业级组件库、中文友好 |
| 构建工具 | Vite | 快速开发体验 |
| 后端 | FastAPI | 高性能、自动 API 文档 |
| ORM | SQLAlchemy | Python 最流行的 ORM |
| 数据库 | MySQL | 稳定、广泛使用 |
| 认证 | JWT (PyJWT + bcrypt) | 无状态、安全 |

---

## 2. 系统架构

### 2.1 整体架构

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   浏览器     │────▶│  前端服务    │────▶│  后端 API    │
│ localhost:3000│     │  Vite Dev   │     │ FastAPI:8000 │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                                │
                                         ┌──────▼──────┐
                                         │   MySQL     │
                                         │  数据库      │
                                         └─────────────┘

独立运行:
┌─────────────┐                        ┌─────────────┐
│  电脑终端    │───collect_pc.py───────▶│  后端 API    │
└─────────────┘                        └─────────────┘
┌─────────────┐
│  手机浏览器  │───扫码页面──────────────▶│  后端 API    │
└─────────────┘                        └─────────────┘
```

### 2.2 请求流程

```
用户操作 → React 组件 → axios 请求 → Vite 代理 → FastAPI 路由 → SQLAlchemy → MySQL
                                   /api/* → localhost:8000
```

### 2.3 认证流程

```
登录: POST /api/v1/users/login
  → 验证用户名密码
  → 生成 JWT Token (含 user_id, 24h 有效期)
  → 返回 access_token

请求: Header "Authorization: Bearer <token>"
  → FastAPI HTTPBearer 提取 token
  → PyJWT 解码验证
  → 查询用户信息
  → 注入 current_user
```

---

## 3. 环境搭建

### 3.1 后端环境

```bash
# 1. 进入项目目录
cd asset-management

# 2. 安装 Python 依赖
pip install -r requirements.txt

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env，填入 MySQL 密码

# 4. 创建数据库（MySQL 命令行）
mysql -u root -p
CREATE DATABASE asset_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;

# 5. 执行建表 SQL
# 参考 DATABASE_DESIGN.md 中的 SQL 语句

# 6. 初始化数据
python run.py init

# 7. 启动服务
python run.py run
```

### 3.2 前端环境

```bash
# 1. 进入前端目录
cd asset-management/frontend

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run dev
```

### 3.3 环境变量说明 (.env)

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `MYSQL_HOST` | MySQL 主机 | localhost |
| `MYSQL_PORT` | MySQL 端口 | 3306 |
| `MYSQL_USER` | MySQL 用户名 | root |
| `MYSQL_PASSWORD` | MySQL 密码 | - |
| `MYSQL_DATABASE` | 数据库名 | asset_management |
| `SECRET_KEY` | JWT 密钥 | - |
| `ALGORITHM` | JWT 算法 | HS256 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token 有效期(分钟) | 1440 (24h) |
| `CORS_ORIGINS` | 允许的跨域来源 | ["http://localhost:3000"] |

### 3.4 Python 依赖清单

| 包名 | 版本 | 用途 |
|------|------|------|
| fastapi | latest | Web 框架 |
| uvicorn[standard] | latest | ASGI 服务器 |
| sqlalchemy | latest | ORM |
| pymysql | latest | MySQL 驱动 |
| pydantic | latest | 数据校验 |
| pydantic-settings | latest | 配置管理 |
| PyJWT | latest | JWT 令牌 |
| bcrypt | latest | 密码加密 |
| python-dotenv | latest | 环境变量 |
| python-multipart | latest | 表单解析 |

> ⚠️ 本项目不使用 passlib 和 python-jose，因为它们在 Python 3.14 上不兼容。

---

## 4. 数据库设计

### 4.1 ER 关系图

```
departments ──────┐
                   ├──▶ users ──────┐
                   │                │
asset_categories ──┤                ├──▶ assets
                   │                │        │
                   │                │        ├──▶ asset_configurations
                   │                │        ├──▶ asset_records
                   │                │        └──▶ asset_maintenance
```

### 4.2 数据表

#### assets - 资产表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| asset_code | VARCHAR(50) UNIQUE | 资产编码 |
| name | VARCHAR(100) | 资产名称 |
| category_id | INT FK | 分类ID |
| brand | VARCHAR(50) | 品牌 |
| model | VARCHAR(100) | 型号 |
| serial_number | VARCHAR(100) | 序列号(SN) |
| mac_address | VARCHAR(50) | MAC 地址 |
| ip_address | VARCHAR(50) | IP 地址 |
| purchase_date | DATE | 购买日期 |
| purchase_price | DECIMAL(10,2) | 购买价格 |
| warranty_date | DATE | 保修到期日 |
| department_id | INT FK | 使用部门ID |
| user_id | INT FK | 使用人ID |
| location | VARCHAR(200) | 存放位置 |
| status | VARCHAR(20) | 状态(在用/闲置/维修中/已报废) |
| remark | TEXT | 备注 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

#### asset_categories - 资产分类表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| name | VARCHAR(50) | 分类名称 |
| parent_id | INT FK | 父分类ID |
| icon | VARCHAR(50) | 图标标识 |
| description | VARCHAR(200) | 分类描述 |

#### asset_configurations - 资产配置表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| asset_id | INT FK UNIQUE | 资产ID |
| cpu | VARCHAR(200) | CPU 型号 |
| memory | VARCHAR(50) | 内存大小 |
| storage | VARCHAR(500) | 存储容量 |
| os | VARCHAR(50) | 操作系统 |
| screen_size | VARCHAR(50) | 屏幕尺寸 |
| other_config | TEXT | 其他配置(JSON) |

#### asset_records - 资产流转记录表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| asset_id | INT FK | 资产ID |
| record_type | VARCHAR(20) | 记录类型(领用/归还/转移/报废/维修/领回) |
| operator_id | INT FK | 操作人ID |
| from_department_id | INT FK | 原部门ID |
| to_department_id | INT FK | 新部门ID |
| from_user_id | INT FK | 原使用人ID |
| to_user_id | INT FK | 新使用人ID |
| from_location | VARCHAR(200) | 原存放位置 |
| to_location | VARCHAR(200) | 新存放位置 |
| remark | TEXT | 备注 |

#### asset_maintenance - 资产维护记录表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| asset_id | INT FK | 资产ID |
| maintenance_type | VARCHAR(20) | 维护类型(维修/保养/升级) |
| description | TEXT | 维护描述 |
| cost | DECIMAL(10,2) | 维护费用 |
| vendor | VARCHAR(100) | 供应商 |
| start_date | DATE | 开始日期 |
| end_date | DATE | 结束日期 |
| status | VARCHAR(20) | 维护状态 |

#### users - 用户表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| username | VARCHAR(50) UNIQUE | 用户名 |
| password_hash | VARCHAR(200) | 密码哈希(bcrypt) |
| real_name | VARCHAR(50) | 真实姓名 |
| email | VARCHAR(100) | 邮箱 |
| phone | VARCHAR(20) | 手机号 |
| department_id | INT FK | 部门ID |
| role | VARCHAR(20) | 角色(admin/user) |
| is_active | BOOLEAN | 是否启用 |

#### departments - 部门表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| name | VARCHAR(50) | 部门名称 |
| parent_id | INT FK | 上级部门ID |
| manager_id | INT FK | 部门负责人ID |
| description | VARCHAR(200) | 部门描述 |

### 4.3 预设数据

初始化脚本 `python run.py init` 会创建：

**部门：**
- 信息技术部、行政部、财务部、人力资源部、市场部

**管理员：**
- 用户名: admin, 密码: admin123

**资产分类（两级）：**

| 大类 | 子类 |
|------|------|
| 电脑 | 台式电脑、笔记本电脑、平板电脑 |
| 手机 | 智能手机、功能手机 |
| 网络设备 | 路由器、交换机、防火墙、无线AP |
| 打印设备 | 激光打印机、喷墨打印机、复印机、碎纸机 |

---

## 5. 后端开发

### 5.1 核心模块

| 模块 | 文件 | 职责 |
|------|------|------|
| 配置 | `app/core/config.py` | 读取 .env，提供 Settings 对象 |
| 数据库 | `app/core/database.py` | SQLAlchemy 引擎和 Session |
| 认证 | `app/core/security.py` | JWT 生成/验证、密码加密 |
| 入口 | `app/main.py` | FastAPI 应用创建、路由注册、中间件 |

### 5.2 认证机制

```python
# 密码加密 (bcrypt)
from app.core.security import get_password_hash, verify_password

hashed = get_password_hash("admin123")  # 加密
ok = verify_password("admin123", hashed)  # 验证

# JWT Token
from app.core.security import create_access_token, decode_access_token

token = create_access_token({"sub": str(user.id)})  # 生成
payload = decode_access_token(token)  # 解码

# 路由保护
from app.core.security import get_current_user, get_current_admin_user

@router.get("/protected")
def protected_route(user: User = Depends(get_current_user)):
    return {"user": user.real_name}

@router.delete("/admin-only")
def admin_only(user: User = Depends(get_current_admin_user)):
    return {"admin": user.real_name}
```

### 5.3 添加新 API

```python
# 1. 在 app/api/ 下创建路由文件
from fastapi import APIRouter, Depends
from ..core.database import get_db
from ..core.security import get_current_user

router = APIRouter(prefix="/new-module", tags=["新模块"])

@router.get("/")
def list_items(db=Depends(get_db), user=Depends(get_current_user)):
    return []

# 2. 在 app/api/__init__.py 中注册
from .new_module import router as new_module_router
api_router.include_router(new_module_router)
```

### 5.4 添加新模型

```python
# 1. 在 app/models/ 下定义模型
from sqlalchemy import Column, String, Integer
from .base import BaseModel

class NewModel(BaseModel):
    __tablename__ = "new_table"
    name = Column(String(100), nullable=False)

# 2. 在 app/models/__init__.py 中导出
from .new_model import NewModel

# 3. 在 app/schemas/ 下定义 Pydantic 模型
# 4. 在 DATABASE_DESIGN.md 中添加建表 SQL
```

---

## 6. 前端开发

### 6.1 页面结构

| 页面 | 路由 | 说明 |
|------|------|------|
| 登录 | `/login` | 用户登录 |
| 仪表盘 | `/` | 资产统计概览 |
| 资产列表 | `/assets` | 资产查询、领用、归还 |
| 新增资产 | `/assets/create` | 创建新资产 |
| 编辑资产 | `/assets/edit/:id` | 编辑资产信息 |
| 分类管理 | `/categories` | 分类 CRUD |
| 用户管理 | `/users` | 用户 CRUD |
| 部门管理 | `/departments` | 部门 CRUD |
| 手机扫码 | `/mobile-scan` | 手机扫描 SN 码 |
| 设备采集 | `/scan` | 手机采集设备信息 |

### 6.2 组件结构

```
src/
├── api/index.ts              # 所有 API 请求
├── contexts/AuthContext.tsx   # 登录状态管理
├── components/Layout/         # 侧边栏布局
└── pages/                     # 页面组件
    ├── Login/                 # 登录表单
    ├── Dashboard/             # 统计卡片 + 图表
    ├── AssetList/             # 表格 + 搜索 + 操作
    ├── AssetForm/             # 表单 + 手机扫码
    ├── CategoryList/          # 分类表格
    ├── UserList/              # 用户表格
    ├── DepartmentList/        # 部门表格
    ├── MobileScan/            # 手机扫码页面
    └── ScanCollect/           # 设备信息采集页面
```

### 6.3 API 调用

```typescript
import { assetApi, userApi } from '../api'

// 获取资产列表
const data = await assetApi.getAssets({ page: 1, page_size: 20 })

// 创建资产
await assetApi.createAsset({ asset_code: 'PC-001', name: '测试电脑' })

// 领用资产
await assetApi.distribute(assetId, { user_id: 1, location: '3楼' })

// 归还资产
await assetApi.returnAsset(assetId)
```

### 6.4 添加新页面

```tsx
// 1. 创建页面组件 src/pages/NewPage/index.tsx
const NewPage = () => {
  return <div>新页面</div>
}
export default NewPage

// 2. 在 src/App.tsx 中添加路由
import NewPage from './pages/NewPage'
<Route path="new-page" element={<NewPage />} />
```

---

## 7. API 接口文档

### 7.1 认证接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/v1/users/login` | 用户登录 | ❌ |

**请求体：**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**响应：**
```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "bearer"
}
```

### 7.2 用户接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| GET | `/api/v1/users/me` | 获取当前用户信息 | ✅ |
| GET | `/api/v1/users/` | 获取用户列表 | ✅ |
| GET | `/api/v1/users/:id` | 获取用户详情 | ✅ |
| POST | `/api/v1/users/` | 创建用户 | ✅ 管理员 |
| PUT | `/api/v1/users/:id` | 更新用户 | ✅ 管理员 |
| DELETE | `/api/v1/users/:id` | 删除用户 | ✅ 管理员 |

### 7.3 部门接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| GET | `/api/v1/users/departments/list` | 获取部门列表 | ✅ |
| POST | `/api/v1/users/departments/` | 创建部门 | ✅ 管理员 |
| PUT | `/api/v1/users/departments/:id` | 更新部门 | ✅ 管理员 |
| DELETE | `/api/v1/users/departments/:id` | 删除部门 | ✅ 管理员 |

### 7.4 资产接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| GET | `/api/v1/assets/` | 资产列表(分页) | ✅ |
| GET | `/api/v1/assets/:id` | 资产详情 | ✅ |
| POST | `/api/v1/assets/` | 创建资产 | ✅ |
| PUT | `/api/v1/assets/:id` | 更新资产 | ✅ |
| DELETE | `/api/v1/assets/:id` | 删除资产 | ✅ 管理员 |
| POST | `/api/v1/assets/:id/distribute` | 资产领用 | ✅ |
| POST | `/api/v1/assets/:id/return` | 资产归还 | ✅ |
| GET | `/api/v1/assets/my/assets` | 我的资产 | ✅ |

### 7.5 分类接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| GET | `/api/v1/assets/categories/list` | 分类列表 | ✅ |
| POST | `/api/v1/assets/categories/` | 创建分类 | ✅ 管理员 |
| PUT | `/api/v1/assets/categories/:id` | 更新分类 | ✅ 管理员 |
| DELETE | `/api/v1/assets/categories/:id` | 删除分类 | ✅ 管理员 |

### 7.6 记录接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| GET | `/api/v1/assets/:id/records/` | 流转记录 | ✅ |
| POST | `/api/v1/assets/records/` | 创建流转记录 | ✅ |
| GET | `/api/v1/assets/:id/maintenance/` | 维护记录 | ✅ |
| POST | `/api/v1/assets/maintenance/` | 创建维护记录 | ✅ |

### 7.7 统计接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| GET | `/api/v1/assets/stats/overview` | 资产统计概览 | ✅ |
| GET | `/api/v1/assets/stats/by-department` | 按部门统计 | ✅ |

### 7.8 设备采集接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/v1/collect` | 设备信息上报 | ❌ |
| GET | `/api/v1/collect/status` | 采集服务状态 | ❌ |

### 7.9 扫码接口

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/v1/scan/create` | 创建扫码会话 | ❌ |
| GET | `/api/v1/scan/status/:session_id` | 查询扫码状态 | ❌ |
| POST | `/api/v1/scan/submit` | 提交扫码结果 | ❌ |

### 7.10 分页参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | int | 1 | 页码 |
| page_size | int | 20 | 每页数量(最大100) |

### 7.11 筛选参数 (资产列表)

| 参数 | 类型 | 说明 |
|------|------|------|
| name | string | 资产名称(模糊搜索) |
| category_id | int | 分类ID |
| status | string | 状态 |
| department_id | int | 部门ID |
| brand | string | 品牌(模糊搜索) |

---

## 8. 设备采集功能

### 8.1 电脑端采集脚本

位置：`tools/collect_pc.py`

**采集内容：**
- 主机名、操作系统、架构
- 品牌、型号（Windows/macOS）
- 序列号(SN)
- MAC 地址
- CPU 型号、核心数
- 内存大小
- 硬盘分区及容量

**使用方法：**

```bash
# 安装依赖
pip install requests psutil

# 运行采集
python tools/collect_pc.py
```

**配置修改：**

编辑 `tools/collect_pc.py` 顶部的配置：

```python
API_BASE_URL = "http://localhost:8000"  # 后端地址
AUTH_TOKEN = ""                          # 可选：登录 token
ASSET_CODE = ""                          # 可选：资产编码
```

**上报数据格式：**

```json
{
  "name": "主机名",
  "brand": "品牌",
  "model": "型号",
  "serial_number": "SN码",
  "mac_address": "AA:BB:CC:DD:EE:FF",
  "cpu": "Intel Core (8核16线程)",
  "memory": "16.0GB",
  "storage": "C:\\ 237GB, D:\\ 466GB",
  "os": "Windows 11 10.0.22621",
  "other_config": "{\"hostname\":\"...\",\"architecture\":\"AMD64\"}"
}
```

### 8.2 自动采集流程

```
1. 在电脑上运行 collect_pc.py
2. 脚本自动采集硬件信息
3. POST 到 /api/v1/collect
4. 后端自动创建/更新资产记录
5. 前端刷新即可看到
```

---

## 9. 手机扫码功能

### 9.1 SN 码扫码录入

用于新增/编辑资产时，用手机扫描设备上的 SN 条形码。

**流程：**

```
电脑端                              手机端
  │                                   │
  ├─ 点击「手机扫」按钮                │
  ├─ 弹出二维码                        │
  ├─ 轮询等待... ←─────────────────── 手机扫二维码
  │                                   ├─ 打开扫码页面
  │                                   ├─ 开启摄像头(HTTPS)
  │                                   ├─ 手动输入 SN 码
  │                                   └─ 点击提交
  ├─ SN 自动填入表单 ←─────────────── 
  └─ 继续填写其他信息
```

### 9.2 设备信息采集页面

用于已创建的资产，让设备使用人通过手机扫码上报设备信息。

**访问地址：**
```
http://服务器IP:3000/scan?sn=资产编码&id=资产ID
```

### 9.3 注意事项

- 手机和电脑必须在 **同一网络**
- 摄像头扫码需要 **HTTPS**（开发环境只能用手动输入）
- 二维码有效期 **5 分钟**
- 使用第三方 QR 码 API 生成二维码

---

## 10. 部署指南

### 10.1 开发环境

```bash
# 后端
python run.py run  # localhost:8000, 热更新

# 前端
npm run dev        # localhost:3000, 热更新 + API 代理
```

### 10.2 生产环境（手动部署）

#### 后端部署

```bash
# 1. 安装依赖
pip install -r requirements.txt

# 2. 配置 .env
# 关闭 DEBUG，设置强密码

# 3. 使用 gunicorn + uvicorn workers
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000
```

#### 前端部署

```bash
# 1. 构建
cd frontend
npm run build

# 2. 静态文件部署到 Nginx
# nginx.conf 示例：
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 10.3 HTTPS 配置

手机摄像头扫码需要 HTTPS，可用 Let's Encrypt 免费证书：

```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
}
```

---

## 11. Docker 容器部署

### 11.1 环境要求

- Docker 20.10+
- Docker Compose 2.0+

### 11.2 快速启动

```bash
# 1. 克隆项目
git clone https://github.com/your-username/asset-management.git
cd asset-management

# 2. 配置环境变量
cp .env.docker .env
# 编辑 .env，修改 MYSQL_ROOT_PASSWORD 和 SECRET_KEY

# 3. 一键启动
docker-compose up -d

# 4. 初始化数据（首次启动）
docker-compose exec backend python run.py init

# 5. 访问系统
# 前端: http://localhost
# 后端 API: http://localhost:8000/docs
```

### 11.3 服务架构

```
┌─────────────────────────────────────────┐
│              Docker Compose             │
├─────────────┬─────────────┬─────────────┤
│   Frontend  │   Backend   │    MySQL    │
│   Nginx:80  │ FastAPI:8000│    3306     │
└─────────────┴──────┬──────┴─────────────┘
                     │
              ┌──────▼──────┐
              │ asset-network│
              │  (bridge)   │
              └─────────────┘
```

### 11.4 Docker 命令参考

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f backend    # 后端日志
docker-compose logs -f frontend   # 前端日志
docker-compose logs -f mysql      # 数据库日志

# 停止服务
docker-compose down

# 停止并删除数据
docker-compose down -v

# 重新构建
docker-compose build
docker-compose up -d --build

# 进入容器
docker-compose exec backend bash   # 后端容器
docker-compose exec mysql mysql -u root -p  # 数据库
```

### 11.5 数据持久化

MySQL 数据存储在 Docker volume `mysql_data` 中，即使容器停止数据也不会丢失。

```bash
# 查看 volumes
docker volume ls

# 删除数据（危险！）
docker volume rm asset-management_mysql_data
```

### 11.6 自定义配置

修改 `.env` 文件后需要重启服务：

```bash
docker-compose down
docker-compose up -d
```

### 11.7 常用 Docker 操作

```bash
# 查看容器资源占用
docker stats

# 查看容器详细信息
docker inspect asset-backend

# 重启单个服务
docker-compose restart backend

# 查看容器内文件
docker-compose exec backend ls /app
```

---

## 12. GitHub 上传指南

### 12.1 准备工作

```bash
# 1. 初始化 Git（如果还没有）
git init

# 2. 检查 .gitignore 确保敏感文件不会被提交
cat .gitignore
# 应包含: .env, __pycache__/, node_modules/, *.pyc
```

### 12.2 创建 GitHub 仓库

1. 登录 GitHub
2. 点击右上角 `+` → `New repository`
3. 填写仓库名称：`asset-management`
4. 选择 `Public` 或 `Private`
5. **不要**勾选 Initialize with README（我们已有）
6. 点击 `Create repository`

### 12.3 推送代码

```bash
# 1. 添加远程仓库（替换为你的用户名）
git remote add origin https://github.com/your-username/asset-management.git

# 2. 添加所有文件
git add .

# 3. 检查将要提交的文件
git status
# 确认没有 .env、node_modules 等敏感文件

# 4. 提交
git commit -m "feat: IT 资产管理系统 v1.0.0"

# 5. 推送
git branch -M main
git push -u origin main
```

### 12.4 添加 .gitignore（已配置）

项目已包含 `.gitignore`，排除以下文件：

```
.env              # 环境变量（含密码）
__pycache__/      # Python 缓存
node_modules/     # Node.js 依赖
frontend/dist/    # 构建产物
*.pyc              # Python 编译文件
mysql_data/       # Docker 数据
```

### 12.5 克隆后快速启动

```bash
# 克隆
git clone https://github.com/your-username/asset-management.git
cd asset-management

# 方式一：Docker 一键启动
cp .env.docker .env
docker-compose up -d
docker-compose exec backend python run.py init

# 方式二：手动启动
pip install -r requirements.txt
cp .env.example .env
# 编辑 .env 填入 MySQL 密码
python run.py init
python run.py run

# 前端
cd frontend
npm install
npm run dev
```

---

## 13. 常见问题

### Q: 后端启动报错 `No module named 'app'`

确保在 `asset-management/` 目录下执行 `python run.py run`。

### Q: 数据库连接失败

1. 检查 `.env` 中的 MySQL 密码
2. 确保 MySQL 服务已启动
3. 确保已创建 `asset_management` 数据库

### Q: 登录报错 `用户名或密码错误`

```bash
python run.py init  # 重新初始化管理员密码
```

### Q: 前端页面空白

按 F12 打开开发者工具，查看 Console 标签的红色报错信息。

### Q: 资产列表 500 错误

可能是 `asset_configurations` 表字段太短，执行：

```sql
ALTER TABLE asset_configurations MODIFY COLUMN storage VARCHAR(500);
ALTER TABLE asset_configurations MODIFY COLUMN cpu VARCHAR(200);
```

### Q: 手机扫码无法访问

1. 确保手机和电脑在同一 WiFi
2. Vite 需要配置 `host: '0.0.0.0'`（已配置）
3. 摄像头需要 HTTPS（开发环境只能手动输入）

### Q: Python 3.14 兼容问题

本项目已处理以下兼容问题：
- ❌ 不使用 `passlib`（换用 `bcrypt` 直接加密）
- ❌ 不使用 `python-jose`（换用 `PyJWT`）
- ✅ JWT `sub` 字段使用字符串类型

### Q: 删除资产报错

已修复：删除资产时会先清理关联数据（配置、记录），再删除资产本身。

---

## 更新日志

### v1.0.0 (2026-08-22)

- ✅ 项目初始化
- ✅ 后端 API（资产/用户/部门/分类 CRUD）
- ✅ JWT 认证系统
- ✅ 前端界面（React + Ant Design）
- ✅ 设备自动采集脚本
- ✅ 手机扫码录入 SN 码
- ✅ 资产领用/归还功能
- ✅ 数据统计仪表盘
- ✅ Docker 容器化部署
- ✅ 完整开发文档
