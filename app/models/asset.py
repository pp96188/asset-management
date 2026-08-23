from sqlalchemy import Column, String, Integer, Date, Text, ForeignKey, Numeric
from sqlalchemy.orm import relationship

from .base import BaseModel


class Asset(BaseModel):
    """资产表"""
    __tablename__ = "assets"

    asset_code = Column(String(50), unique=True, nullable=False, comment="资产编码")
    name = Column(String(100), nullable=False, comment="资产名称")
    category_id = Column(Integer, ForeignKey("asset_categories.id"), comment="分类ID")
    brand = Column(String(50), comment="品牌")
    model = Column(String(100), comment="型号")
    serial_number = Column(String(100), comment="序列号")
    mac_address = Column(String(50), comment="MAC地址")
    ip_address = Column(String(50), comment="IP地址")
    purchase_date = Column(Date, comment="购买日期")
    purchase_price = Column(Numeric(10, 2), comment="购买价格(元)")
    warranty_date = Column(Date, comment="保修到期日")
    department_id = Column(Integer, ForeignKey("departments.id"), comment="使用部门ID")
    user_id = Column(Integer, ForeignKey("users.id"), comment="使用人ID")
    location = Column(String(200), comment="存放位置")
    status = Column(String(20), default="闲置", comment="资产状态")
    remark = Column(Text, comment="备注")

    # 关联关系
    category = relationship("AssetCategory", back_populates="assets", foreign_keys=[category_id])
    department = relationship("Department", back_populates="assets", foreign_keys=[department_id])
    user = relationship("User", back_populates="assets", foreign_keys=[user_id])
    configuration = relationship("AssetConfiguration", back_populates="asset", uselist=False)
    records = relationship("AssetRecord", back_populates="asset")
    maintenances = relationship("AssetMaintenance", back_populates="asset")


class AssetCategory(BaseModel):
    """资产分类表"""
    __tablename__ = "asset_categories"

    name = Column(String(50), nullable=False, comment="分类名称")
    parent_id = Column(Integer, ForeignKey("asset_categories.id"), comment="父分类ID")
    icon = Column(String(50), comment="图标标识")
    description = Column(String(200), comment="分类描述")

    # 关联关系
    assets = relationship("Asset", back_populates="category", foreign_keys="[Asset.category_id]")


class AssetRecord(BaseModel):
    """资产流转记录表"""
    __tablename__ = "asset_records"

    asset_id = Column(Integer, ForeignKey("assets.id"), nullable=False, comment="资产ID")
    record_type = Column(String(20), nullable=False, comment="记录类型")
    operator_id = Column(Integer, ForeignKey("users.id"), comment="操作人ID")
    from_department_id = Column(Integer, ForeignKey("departments.id"), comment="原部门ID")
    to_department_id = Column(Integer, ForeignKey("departments.id"), comment="新部门ID")
    from_user_id = Column(Integer, ForeignKey("users.id"), comment="原使用人ID")
    to_user_id = Column(Integer, ForeignKey("users.id"), comment="新使用人ID")
    from_location = Column(String(200), comment="原存放位置")
    to_location = Column(String(200), comment="新存放位置")
    remark = Column(Text, comment="备注")

    # 关联关系 - 所有多外键关系都显式指定
    asset = relationship("Asset", back_populates="records", foreign_keys=[asset_id])
    operator = relationship("User", foreign_keys=[operator_id])
    from_department = relationship("Department", foreign_keys=[from_department_id])
    to_department = relationship("Department", foreign_keys=[to_department_id])
    from_user = relationship("User", foreign_keys=[from_user_id])
    to_user = relationship("User", foreign_keys=[to_user_id])


class AssetMaintenance(BaseModel):
    """资产维护记录表"""
    __tablename__ = "asset_maintenance"

    asset_id = Column(Integer, ForeignKey("assets.id"), nullable=False, comment="资产ID")
    maintenance_type = Column(String(20), nullable=False, comment="维护类型")
    description = Column(Text, comment="维护描述")
    cost = Column(Numeric(10, 2), comment="维护费用(元)")
    vendor = Column(String(100), comment="供应商/维修商")
    start_date = Column(Date, comment="开始日期")
    end_date = Column(Date, comment="结束日期")
    status = Column(String(20), default="进行中", comment="维护状态")
    remark = Column(Text, comment="备注")

    # 关联关系
    asset = relationship("Asset", back_populates="maintenances", foreign_keys=[asset_id])


class AssetConfiguration(BaseModel):
    """资产配置表 (用于记录IT设备详细配置)"""
    __tablename__ = "asset_configurations"

    asset_id = Column(Integer, ForeignKey("assets.id"), nullable=False, unique=True, comment="资产ID")
    cpu = Column(String(100), comment="CPU型号")
    memory = Column(String(50), comment="内存大小")
    storage = Column(String(50), comment="存储容量")
    os = Column(String(50), comment="操作系统")
    screen_size = Column(String(50), comment="屏幕尺寸")
    other_config = Column(Text, comment="其他配置(JSON)")

    # 关联关系
    asset = relationship("Asset", back_populates="configuration", foreign_keys=[asset_id])
