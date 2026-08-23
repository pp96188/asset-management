# IT 资产管理系统 - 数据库设计说明书

## 1. 概述

本系统用于管理企业 IT 设备资产，包括电脑、手机、网络设备、打印机等。

## 2. 数据库环境

- **数据库**: MySQL 5.7+ 或 8.0+
- **字符集**: utf8mb4
- **排序规则**: utf8mb4_unicode_ci

## 3. 创建数据库

```sql
-- 创建数据库
CREATE DATABASE asset_management 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE asset_management;
```

---

## 4. 表结构设计

### 4.1 部门表 (departments)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT | 主键ID |
| name | VARCHAR(50) | NOT NULL | 部门名称 |
| parent_id | INT | NULL, FK -> departments.id | 上级部门ID |
| manager_id | INT | NULL, FK -> users.id | 部门负责人ID |
| description | VARCHAR(200) | NULL | 部门描述 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

```sql
CREATE TABLE departments (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    name VARCHAR(50) NOT NULL COMMENT '部门名称',
    parent_id INT NULL COMMENT '上级部门ID',
    manager_id INT NULL COMMENT '部门负责人ID',
    description VARCHAR(200) NULL COMMENT '部门描述',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL,
    INDEX idx_parent_id (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='部门表';
```

### 4.2 用户表 (users)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT | 主键ID |
| username | VARCHAR(50) | UNIQUE, NOT NULL | 用户名 |
| password_hash | VARCHAR(200) | NOT NULL | 密码哈希 |
| real_name | VARCHAR(50) | NOT NULL | 真实姓名 |
| email | VARCHAR(100) | NULL | 邮箱 |
| phone | VARCHAR(20) | NULL | 手机号 |
| department_id | INT | NULL, FK -> departments.id | 部门ID |
| role | VARCHAR(20) | DEFAULT 'user' | 角色(admin/user) |
| is_active | BOOLEAN | DEFAULT TRUE | 是否启用 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

```sql
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    username VARCHAR(50) UNIQUE NOT NULL COMMENT '用户名',
    password_hash VARCHAR(200) NOT NULL COMMENT '密码哈希',
    real_name VARCHAR(50) NOT NULL COMMENT '真实姓名',
    email VARCHAR(100) NULL COMMENT '邮箱',
    phone VARCHAR(20) NULL COMMENT '手机号',
    department_id INT NULL COMMENT '部门ID',
    role VARCHAR(20) DEFAULT 'user' COMMENT '角色(admin/user)',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    INDEX idx_department_id (department_id),
    INDEX idx_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';
```

### 4.3 资产分类表 (asset_categories)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT | 主键ID |
| name | VARCHAR(50) | NOT NULL | 分类名称 |
| parent_id | INT | NULL, FK -> asset_categories.id | 父分类ID |
| icon | VARCHAR(50) | NULL | 图标标识 |
| description | VARCHAR(200) | NULL | 分类描述 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

**预设分类数据:**
| id | name | parent_id | 说明 |
|----|------|-----------|------|
| 1 | 电脑 | NULL | 电脑大类 |
| 2 | 手机 | NULL | 手机大类 |
| 3 | 网络设备 | NULL | 网络设备大类 |
| 4 | 打印设备 | NULL | 打印设备大类 |
| 5 | 台式电脑 | 1 | 电脑子类 |
| 6 | 笔记本电脑 | 1 | 电脑子类 |
| 7 | 平板电脑 | 1 | 电脑子类 |
| 8 | 智能手机 | 2 | 手机子类 |
| 9 | 功能手机 | 2 | 手机子类 |
| 10 | 路由器 | 3 | 网络设备子类 |
| 11 | 交换机 | 3 | 网络设备子类 |
| 12 | 防火墙 | 3 | 网络设备子类 |
| 13 | 无线AP | 3 | 网络设备子类 |
| 14 | 激光打印机 | 4 | 打印设备子类 |
| 15 | 喷墨打印机 | 4 | 打印设备子类 |
| 16 | 复印机 | 4 | 打印设备子类 |
| 17 | 碎纸机 | 4 | 打印设备子类 |

```sql
CREATE TABLE asset_categories (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    name VARCHAR(50) NOT NULL COMMENT '分类名称',
    parent_id INT NULL COMMENT '父分类ID',
    icon VARCHAR(50) NULL COMMENT '图标标识',
    description VARCHAR(200) NULL COMMENT '分类描述',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (parent_id) REFERENCES asset_categories(id) ON DELETE SET NULL,
    INDEX idx_parent_id (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产分类表';

-- 插入预设分类数据
INSERT INTO asset_categories (id, name, parent_id, icon, description) VALUES
(1, '电脑', NULL, 'computer', '电脑大类'),
(2, '手机', NULL, 'phone', '手机大类'),
(3, '网络设备', NULL, 'network', '网络设备大类'),
(4, '打印设备', NULL, 'printer', '打印设备大类'),
(5, '台式电脑', 1, 'desktop', '台式电脑'),
(6, '笔记本电脑', 1, 'laptop', '笔记本电脑'),
(7, '平板电脑', 1, 'tablet', '平板电脑'),
(8, '智能手机', 2, 'smartphone', '智能手机'),
(9, '功能手机', 2, 'featurephone', '功能手机'),
(10, '路由器', 3, 'router', '路由器'),
(11, '交换机', 3, 'switch', '交换机'),
(12, '防火墙', 3, 'firewall', '防火墙'),
(13, '无线AP', 3, 'wifi', '无线AP'),
(14, '激光打印机', 4, 'laser_printer', '激光打印机'),
(15, '喷墨打印机', 4, 'inkjet_printer', '喷墨打印机'),
(16, '复印机', 4, 'copier', '复印机'),
(17, '碎纸机', 4, 'shredder', '碎纸机');
```

### 4.4 资产表 (assets)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT | 主键ID |
| asset_code | VARCHAR(50) | UNIQUE, NOT NULL | 资产编码 |
| name | VARCHAR(100) | NOT NULL | 资产名称 |
| category_id | INT | NULL, FK -> asset_categories.id | 分类ID |
| brand | VARCHAR(50) | NULL | 品牌 |
| model | VARCHAR(100) | NULL | 型号 |
| serial_number | VARCHAR(100) | NULL | 序列号 |
| mac_address | VARCHAR(50) | NULL | MAC地址(网络设备) |
| ip_address | VARCHAR(50) | NULL | IP地址(网络设备) |
| purchase_date | DATE | NULL | 购买日期 |
| purchase_price | DECIMAL(10,2) | NULL | 购买价格(元) |
| warranty_date | DATE | NULL | 保修到期日 |
| department_id | INT | NULL, FK -> departments.id | 使用部门ID |
| user_id | INT | NULL, FK -> users.id | 使用人ID |
| location | VARCHAR(200) | NULL | 存放位置 |
| status | VARCHAR(20) | DEFAULT '闲置' | 资产状态 |
| remark | TEXT | NULL | 备注 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

**资产状态枚举:**
| 状态 | 说明 |
|------|------|
| 在用 | 正在使用中 |
| 闲置 | 未分配使用 |
| 维修中 | 维修/保养中 |
| 已报废 | 已报废处理 |
| 已丢失 | 遗失 |

```sql
CREATE TABLE assets (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    asset_code VARCHAR(50) UNIQUE NOT NULL COMMENT '资产编码',
    name VARCHAR(100) NOT NULL COMMENT '资产名称',
    category_id INT NULL COMMENT '分类ID',
    brand VARCHAR(50) NULL COMMENT '品牌',
    model VARCHAR(100) NULL COMMENT '型号',
    serial_number VARCHAR(100) NULL COMMENT '序列号',
    mac_address VARCHAR(50) NULL COMMENT 'MAC地址',
    ip_address VARCHAR(50) NULL COMMENT 'IP地址',
    purchase_date DATE NULL COMMENT '购买日期',
    purchase_price DECIMAL(10,2) NULL COMMENT '购买价格(元)',
    warranty_date DATE NULL COMMENT '保修到期日',
    department_id INT NULL COMMENT '使用部门ID',
    user_id INT NULL COMMENT '使用人ID',
    location VARCHAR(200) NULL COMMENT '存放位置',
    status VARCHAR(20) DEFAULT '闲置' COMMENT '资产状态',
    remark TEXT NULL COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (category_id) REFERENCES asset_categories(id) ON DELETE SET NULL,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_category_id (category_id),
    INDEX idx_department_id (department_id),
    INDEX idx_user_id (user_id),
    INDEX idx_status (status),
    INDEX idx_asset_code (asset_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产表';
```

### 4.5 资产流转记录表 (asset_records)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT | 主键ID |
| asset_id | INT | NOT NULL, FK -> assets.id | 资产ID |
| record_type | VARCHAR(20) | NOT NULL | 记录类型 |
| operator_id | INT | NULL, FK -> users.id | 操作人ID |
| from_department_id | INT | NULL, FK -> departments.id | 原部门ID |
| to_department_id | INT | NULL, FK -> departments.id | 新部门ID |
| from_user_id | INT | NULL, FK -> users.id | 原使用人ID |
| to_user_id | INT | NULL, FK -> users.id | 新使用人ID |
| from_location | VARCHAR(200) | NULL | 原存放位置 |
| to_location | VARCHAR(200) | NULL | 新存放位置 |
| remark | TEXT | NULL | 备注 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

**记录类型枚举:**
| 类型 | 说明 |
|------|------|
| 领用 | 资产领用 |
| 归还 | 资产归还 |
| 转移 | 部门/人员转移 |
| 报废 | 资产报废 |
| 维修 | 送修 |
| 领回 | 维修领回 |

```sql
CREATE TABLE asset_records (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    asset_id INT NOT NULL COMMENT '资产ID',
    record_type VARCHAR(20) NOT NULL COMMENT '记录类型',
    operator_id INT NULL COMMENT '操作人ID',
    from_department_id INT NULL COMMENT '原部门ID',
    to_department_id INT NULL COMMENT '新部门ID',
    from_user_id INT NULL COMMENT '原使用人ID',
    to_user_id INT NULL COMMENT '新使用人ID',
    from_location VARCHAR(200) NULL COMMENT '原存放位置',
    to_location VARCHAR(200) NULL COMMENT '新存放位置',
    remark TEXT NULL COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (from_department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (to_department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_asset_id (asset_id),
    INDEX idx_record_type (record_type),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产流转记录表';
```

### 4.6 资产维护记录表 (asset_maintenance)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT | 主键ID |
| asset_id | INT | NOT NULL, FK -> assets.id | 资产ID |
| maintenance_type | VARCHAR(20) | NOT NULL | 维护类型 |
| description | TEXT | NULL | 维护描述 |
| cost | DECIMAL(10,2) | NULL | 维护费用(元) |
| vendor | VARCHAR(100) | NULL | 供应商/维修商 |
| start_date | DATE | NULL | 开始日期 |
| end_date | DATE | NULL | 结束日期 |
| status | VARCHAR(20) | DEFAULT '进行中' | 维护状态 |
| remark | TEXT | NULL | 备注 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

**维护类型枚举:**
| 类型 | 说明 |
|------|------|
| 维修 | 故障维修 |
| 保养 | 定期保养 |
| 升级 | 硬件/软件升级 |

**维护状态枚举:**
| 状态 | 说明 |
|------|------|
| 进行中 | 维护中 |
| 已完成 | 维护完成 |
| 已取消 | 取消维护 |

```sql
CREATE TABLE asset_maintenance (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    asset_id INT NOT NULL COMMENT '资产ID',
    maintenance_type VARCHAR(20) NOT NULL COMMENT '维护类型',
    description TEXT NULL COMMENT '维护描述',
    cost DECIMAL(10,2) NULL COMMENT '维护费用(元)',
    vendor VARCHAR(100) NULL COMMENT '供应商/维修商',
    start_date DATE NULL COMMENT '开始日期',
    end_date DATE NULL COMMENT '结束日期',
    status VARCHAR(20) DEFAULT '进行中' COMMENT '维护状态',
    remark TEXT NULL COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    INDEX idx_asset_id (asset_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产维护记录表';
```

### 4.7 资产配置表 (asset_configurations)

用于记录 IT 设备的详细配置信息（如电脑配置、手机配置等）

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT | 主键ID |
| asset_id | INT | NOT NULL, FK -> assets.id | 资产ID |
| cpu | VARCHAR(100) | NULL | CPU型号 |
| memory | VARCHAR(50) | NULL | 内存大小 |
| storage | VARCHAR(50) | NULL | 存储容量 |
| os | VARCHAR(50) | NULL | 操作系统 |
| screen_size | VARCHAR(50) | NULL | 屏幕尺寸 |
| other_config | TEXT | NULL | 其他配置(JSON格式) |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

```sql
CREATE TABLE asset_configurations (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    asset_id INT NOT NULL COMMENT '资产ID',
    cpu VARCHAR(100) NULL COMMENT 'CPU型号',
    memory VARCHAR(50) NULL COMMENT '内存大小',
    storage VARCHAR(50) NULL COMMENT '存储容量',
    os VARCHAR(50) NULL COMMENT '操作系统',
    screen_size VARCHAR(50) NULL COMMENT '屏幕尺寸',
    other_config TEXT NULL COMMENT '其他配置(JSON)',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    UNIQUE KEY uk_asset_id (asset_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产配置表';
```

---

## 5. 表关系图

```
departments (部门表)
    ├── departments (自关联: 上级部门)
    ├── users (用户表: 部门成员)
    └── assets (资产表: 部门资产)

users (用户表)
    ├── departments (所属部门)
    ├── assets (使用的资产)
    ├── asset_records (操作记录)
    └── asset_maintenance (维护记录)

asset_categories (资产分类表)
    └── assets (该分类下的资产)

assets (资产表)
    ├── asset_categories (所属分类)
    ├── departments (所属部门)
    ├── users (使用人)
    ├── asset_configurations (设备配置)
    ├── asset_records (流转记录)
    └── asset_maintenance (维护记录)
```

---

## 6. 资产编码规则

建议采用以下编码规则:

```
[分类代码]-[年份][月份]-[序号]

示例:
PC-202401-001    # 电脑类, 2024年1月, 第1台
PH-202401-001    # 手机类, 2024年1月, 第1部
NW-202401-001    # 网络设备, 2024年1月, 第1台
PT-202401-001    # 打印设备, 2024年1月, 第1台

分类代码:
- PC: 电脑 (Personal Computer)
- PH: 手机 (Phone)
- NW: 网络设备 (Network)
- PT: 打印设备 (Printer)
```

---

## 7. 初始数据

### 7.1 默认管理员

```sql
-- 密码: admin123 (需替换为实际哈希值)
INSERT INTO users (username, password_hash, real_name, role) VALUES
('admin', '$2b$12$LJ3m4ks3hH/5S5x5z5z5zOQx5z5z5z5z5z5z5z5z5z5z5z5z', '系统管理员', 'admin');
```

### 7.2 默认部门

```sql
INSERT INTO departments (name, description) VALUES
('信息技术部', 'IT部门'),
('行政部', '行政管理部门'),
('财务部', '财务部门'),
('人力资源部', '人事部门');
```

---

## 8. 注意事项

1. **字符集**: 所有表使用 utf8mb4 字符集，支持 emoji 等特殊字符
2. **外键**: 使用 ON DELETE SET NULL 或 ON DELETE CASCADE，避免数据孤岛
3. **索引**: 为常用查询字段创建索引，提高查询性能
4. **软删除**: 建议后期增加 is_deleted 字段实现软删除
5. **审计日志**: 建议增加操作日志表记录重要操作

---

## 9. 后续扩展建议

1. **操作日志表 (operation_logs)** - 记录用户操作
2. **资产标签表 (asset_tags)** - 支持多标签分类
3. **供应商表 (vendors)** - 管理设备供应商
4. **合同表 (contracts)** - 管理采购合同
5. **盘点任务表 (inventory_tasks)** - 资产盘点功能
