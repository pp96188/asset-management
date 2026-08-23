# IT 资产管理系统

企业级 IT 设备资产管理平台，支持电脑、手机、网络设备、打印设备的全生命周期管理。

## 功能特性

| 模块 | 功能 |
|------|------|
| **资产管理** | 资产 CRUD、SN 码、MAC 地址、设备配置 |
| **资产流转** | 领用、归还、转移、报废全流程 |
| **设备采集** | 电脑脚本自动采集、手机扫码录入 |
| **分类管理** | 两级分类（电脑/手机/网络设备/打印设备） |
| **用户管理** | 用户 CRUD、角色权限（admin/user） |
| **部门管理** | 部门 CRUD |
| **数据统计** | 资产概览、状态分布、部门统计 |

## 技术栈

| 层级 | 技术 |
|------|------|
| **前端** | React 18 + TypeScript + Ant Design + Vite |
| **后端** | Python 3.14 + FastAPI + SQLAlchemy + PyJWT |
| **数据库** | MySQL 8.0 |
| **认证** | JWT (PyJWT + bcrypt) |

## 快速开始

### 方式一：Docker 一键部署（推荐）

```bash
# 1. 克隆项目
git clone https://github.com/your-username/asset-management.git
cd asset-management

# 2. 配置环境变量
cp .env.docker .env
# 编辑 .env，修改密码

# 3. 启动
docker-compose up -d

# 4. 初始化数据
docker-compose exec backend python run.py init
```

访问：http://localhost

### 方式二：手动部署

#### 环境要求

- Python 3.10+
- Node.js 16+
- MySQL 5.7+ / 8.0

#### 1. 数据库准备

```sql
CREATE DATABASE asset_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

参考 `DATABASE_DESIGN.md` 执行建表 SQL。

#### 2. 启动后端

```bash
cd asset-management

# 安装依赖
pip install -r requirements.txt

# 配置数据库
# 编辑 .env 文件，填入 MySQL 密码

# 初始化数据（部门、管理员、分类）
python run.py init

# 启动服务
python run.py run
```

API 文档：http://localhost:8000/docs

#### 3. 启动前端

```bash
cd asset-management/frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问：http://localhost:3000

### 默认账号

- 用户名：`admin`
- 密码：`admin123`

## 项目结构

```
asset-management/
├── app/                        # 后端应用
│   ├── api/                    # API 路由
│   │   ├── assets.py           # 资产 CRUD + 领用归还 + 统计
│   │   ├── users.py            # 用户/部门 CRUD + 登录
│   │   ├── collect.py          # 设备自动采集接口
│   │   └── scan.py             # 手机扫码同步接口
│   ├── core/                   # 核心配置
│   │   ├── config.py           # 应用配置（读取 .env）
│   │   ├── database.py         # 数据库连接
│   │   └── security.py         # JWT 认证 + 密码加密
│   ├── models/                 # SQLAlchemy 数据模型
│   │   ├── base.py             # 基础模型类
│   │   ├── asset.py            # 资产/分类/配置/记录
│   │   └── user.py             # 用户/部门
│   ├── schemas/                # Pydantic 请求/响应模型
│   ├── init_data.py            # 数据初始化脚本
│   └── main.py                 # FastAPI 应用入口
├── frontend/                   # 前端应用
│   └── src/
│       ├── api/index.ts        # API 请求封装
│       ├── components/Layout/  # 侧边栏布局
│       ├── contexts/           # 认证上下文
│       └── pages/              # 页面组件
│           ├── Login/          # 登录页
│           ├── Dashboard/      # 仪表盘
│           ├── AssetList/      # 资产列表
│           ├── AssetForm/      # 新增/编辑资产
│           ├── CategoryList/   # 分类管理
│           ├── UserList/       # 用户管理
│           ├── DepartmentList/ # 部门管理
│           ├── MobileScan/     # 手机扫码页面
│           └── ScanCollect/    # 设备信息采集页面
├── tools/                      # 工具脚本
│   └── collect_pc.py           # 电脑端自动采集脚本
├── DATABASE_DESIGN.md          # 数据库设计文档
├── DEVELOPMENT.md              # 开发文档
├── requirements.txt            # Python 依赖
├── .env.example                # 环境变量模板
└── run.py                      # 启动脚本
```

## 开发文档

详细开发文档请查看 [DEVELOPMENT.md](./DEVELOPMENT.md)，包含：

- 系统架构说明
- 数据库设计
- API 接口文档
- Docker 部署指南
- GitHub 上传指南
- 常见问题

## License

MIT
