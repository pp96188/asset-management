from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, datetime
from decimal import Decimal


# ========== 资产分类 ==========

class AssetCategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=50, description="分类名称")
    parent_id: Optional[int] = Field(None, description="父分类ID")
    icon: Optional[str] = Field(None, max_length=50, description="图标标识")
    description: Optional[str] = Field(None, max_length=200, description="分类描述")


class AssetCategoryCreate(AssetCategoryBase):
    pass


class AssetCategoryUpdate(AssetCategoryBase):
    name: Optional[str] = Field(None, min_length=1, max_length=50)


class AssetCategoryResponse(AssetCategoryBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ========== 资产配置 ==========

class AssetConfigurationBase(BaseModel):
    cpu: Optional[str] = None
    memory: Optional[str] = None
    storage: Optional[str] = None
    os: Optional[str] = None
    screen_size: Optional[str] = None
    other_config: Optional[str] = None


class AssetConfigurationCreate(AssetConfigurationBase):
    pass


class AssetConfigurationResponse(AssetConfigurationBase):
    id: int
    asset_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ========== 资产 ==========

class AssetBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="资产名称")
    category_id: Optional[int] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    mac_address: Optional[str] = None
    ip_address: Optional[str] = None
    purchase_date: Optional[date] = None
    purchase_price: Optional[Decimal] = None
    warranty_date: Optional[date] = None
    department_id: Optional[int] = None
    user_id: Optional[int] = None
    location: Optional[str] = None
    status: Optional[str] = "闲置"
    remark: Optional[str] = None


class AssetCreate(AssetBase):
    asset_code: str = Field(..., min_length=1, max_length=50, description="资产编码")
    configuration: Optional[AssetConfigurationCreate] = None


class AssetUpdate(AssetBase):
    asset_code: Optional[str] = None
    configuration: Optional[AssetConfigurationCreate] = None


class AssetResponse(BaseModel):
    id: int
    asset_code: str
    name: str
    category_id: Optional[int] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    mac_address: Optional[str] = None
    ip_address: Optional[str] = None
    purchase_date: Optional[date] = None
    purchase_price: Optional[Decimal] = None
    warranty_date: Optional[date] = None
    department_id: Optional[int] = None
    user_id: Optional[int] = None
    location: Optional[str] = None
    status: Optional[str] = None
    remark: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AssetDetailResponse(AssetResponse):
    """资产详情，包含配置信息"""
    configuration: Optional[AssetConfigurationResponse] = None

    class Config:
        from_attributes = True


class AssetListResponse(BaseModel):
    total: int
    items: list[AssetResponse]


# ========== 资产流转记录 ==========

class AssetRecordBase(BaseModel):
    asset_id: int = Field(..., description="资产ID")
    record_type: str = Field(..., description="记录类型(领用/归还/转移/报废/维修/领回)")
    from_department_id: Optional[int] = None
    to_department_id: Optional[int] = None
    from_user_id: Optional[int] = None
    to_user_id: Optional[int] = None
    from_location: Optional[str] = None
    to_location: Optional[str] = None
    remark: Optional[str] = None


class AssetRecordCreate(AssetRecordBase):
    pass


class AssetRecordResponse(AssetRecordBase):
    id: int
    operator_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ========== 维护记录 ==========

class AssetMaintenanceBase(BaseModel):
    asset_id: int = Field(..., description="资产ID")
    maintenance_type: str = Field(..., description="维护类型(维修/保养/升级)")
    description: Optional[str] = None
    cost: Optional[Decimal] = None
    vendor: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = "进行中"
    remark: Optional[str] = None


class AssetMaintenanceCreate(AssetMaintenanceBase):
    pass


class AssetMaintenanceResponse(AssetMaintenanceBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ========== 通用响应 ==========

class MessageResponse(BaseModel):
    message: str
    success: bool = True


class PaginationParams(BaseModel):
    page: int = Field(1, ge=1, description="页码")
    page_size: int = Field(20, ge=1, le=100, description="每页数量")
