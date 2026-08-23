-- ================================================
-- IT 资产管理系统 - 数据库初始化脚本
-- 用于 Docker 容器自动建表
-- ================================================

-- 设置字符集
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- ================================================
-- 部门表
-- ================================================
CREATE TABLE IF NOT EXISTS departments (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    name VARCHAR(50) NOT NULL COMMENT '部门名称',
    parent_id INT NULL COMMENT '上级部门ID',
    manager_id INT NULL COMMENT '部门负责人ID',
    description VARCHAR(200) NULL COMMENT '部门描述',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='部门表';

-- ================================================
-- 用户表
-- ================================================
CREATE TABLE IF NOT EXISTS users (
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
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- ================================================
-- 资产分类表
-- ================================================
CREATE TABLE IF NOT EXISTS asset_categories (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    name VARCHAR(50) NOT NULL COMMENT '分类名称',
    parent_id INT NULL COMMENT '父分类ID',
    icon VARCHAR(50) NULL COMMENT '图标标识',
    description VARCHAR(200) NULL COMMENT '分类描述',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (parent_id) REFERENCES asset_categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产分类表';

-- ================================================
-- 资产表
-- ================================================
CREATE TABLE IF NOT EXISTS assets (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    asset_code VARCHAR(50) UNIQUE NOT NULL COMMENT '资产编码',
    name VARCHAR(100) NOT NULL COMMENT '资产名称',
    category_id INT NULL COMMENT '分类ID',
    brand VARCHAR(50) NULL COMMENT '品牌',
    model VARCHAR(100) NULL COMMENT '型号',
    serial_number VARCHAR(100) NULL COMMENT '序列号(SN)',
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
    INDEX idx_status (status),
    INDEX idx_category (category_id),
    INDEX idx_department (department_id),
    INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产表';

-- ================================================
-- 资产配置表
-- ================================================
CREATE TABLE IF NOT EXISTS asset_configurations (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    asset_id INT NOT NULL COMMENT '资产ID',
    cpu VARCHAR(200) NULL COMMENT 'CPU型号',
    memory VARCHAR(50) NULL COMMENT '内存大小',
    storage VARCHAR(500) NULL COMMENT '存储容量',
    os VARCHAR(50) NULL COMMENT '操作系统',
    screen_size VARCHAR(50) NULL COMMENT '屏幕尺寸',
    other_config TEXT NULL COMMENT '其他配置(JSON)',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    UNIQUE KEY uk_asset_id (asset_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产配置表';

-- ================================================
-- 资产流转记录表
-- ================================================
CREATE TABLE IF NOT EXISTS asset_records (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    asset_id INT NOT NULL COMMENT '资产ID',
    record_type VARCHAR(20) NOT NULL COMMENT '记录类型(领用/归还/转移/报废/维修/领回)',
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
    INDEX idx_asset (asset_id),
    INDEX idx_record_type (record_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产流转记录表';

-- ================================================
-- 资产维护记录表
-- ================================================
CREATE TABLE IF NOT EXISTS asset_maintenance (
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    asset_id INT NOT NULL COMMENT '资产ID',
    maintenance_type VARCHAR(20) NOT NULL COMMENT '维护类型(维修/保养/升级)',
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
    INDEX idx_asset_maintenance (asset_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资产维护记录表';
