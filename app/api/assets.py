from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from datetime import date, datetime, timedelta
from pydantic import BaseModel

from ..core.database import get_db
from ..core.security import get_current_user, get_current_admin_user
from ..models.asset import Asset, AssetCategory, AssetRecord, AssetMaintenance, AssetConfiguration
from ..models.user import User, Department
from ..schemas.asset import (
    AssetCreate,
    AssetUpdate,
    AssetResponse,
    AssetDetailResponse,
    AssetListResponse,
    AssetCategoryCreate,
    AssetCategoryUpdate,
    AssetCategoryResponse,
    AssetRecordCreate,
    AssetRecordResponse,
    AssetMaintenanceCreate,
    AssetMaintenanceResponse,
    AssetConfigurationCreate,
    AssetConfigurationResponse,
    MessageResponse,
)

router = APIRouter(prefix="/assets", tags=["资产管理"])


# ========== 资产领用/归还 ==========

class AssetDistributeRequest(BaseModel):
    user_id: int
    department_id: Optional[int] = None
    location: Optional[str] = None
    remark: Optional[str] = None


class AssetReturnRequest(BaseModel):
    remark: Optional[str] = None


@router.post("/{asset_id}/distribute", response_model=MessageResponse, tags=["资产领用归还"])
def distribute_asset(
    asset_id: int,
    req: AssetDistributeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """资产领用 - 将资产分配给员工"""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")

    if asset.status not in ("闲置",):
        raise HTTPException(status_code=400, detail=f"资产当前状态为「{asset.status}」，只有闲置资产才能领用")

    target_user = db.query(User).filter(User.id == req.user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="领用人不存在")

    old_user_id = asset.user_id
    old_department_id = asset.department_id
    old_location = asset.location

    asset.user_id = req.user_id
    asset.department_id = req.department_id or target_user.department_id
    asset.location = req.location or asset.location
    asset.status = "在用"

    record = AssetRecord(
        asset_id=asset_id,
        record_type="领用",
        operator_id=current_user.id,
        from_user_id=old_user_id,
        to_user_id=req.user_id,
        from_department_id=old_department_id,
        to_department_id=asset.department_id,
        from_location=old_location,
        to_location=asset.location,
        remark=req.remark,
    )
    db.add(record)
    db.commit()

    return MessageResponse(message=f"资产已分配给 {target_user.real_name}")


@router.post("/{asset_id}/return", response_model=MessageResponse, tags=["资产领用归还"])
def return_asset(
    asset_id: int,
    req: AssetReturnRequest = AssetReturnRequest(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """资产归还 - 员工归还资产"""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")

    if asset.status != "在用":
        raise HTTPException(status_code=400, detail=f"资产当前状态为「{asset.status}」，只有在用资产才能归还")

    old_user_id = asset.user_id
    old_department_id = asset.department_id

    asset.user_id = None
    asset.status = "闲置"

    record = AssetRecord(
        asset_id=asset_id,
        record_type="归还",
        operator_id=current_user.id,
        from_user_id=old_user_id,
        from_department_id=old_department_id,
        remark=req.remark,
    )
    db.add(record)
    db.commit()

    return MessageResponse(message="资产已归还")


@router.get("/my/assets", response_model=list[AssetResponse], tags=["资产领用归还"])
def get_my_assets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取当前用户领用的资产"""
    return db.query(Asset).filter(Asset.user_id == current_user.id).all()


# ========== 资产统计 ==========

@router.get("/stats/overview", tags=["数据统计"])
def get_asset_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取资产统计概览"""
    total_assets = db.query(Asset).count()
    status_stats = (
        db.query(Asset.status, func.count(Asset.id))
        .group_by(Asset.status)
        .all()
    )
    status_count = {status: count for status, count in status_stats}
    category_stats = (
        db.query(AssetCategory.name, func.count(Asset.id))
        .join(Asset, Asset.category_id == AssetCategory.id)
        .group_by(AssetCategory.name)
        .all()
    )
    category_count = {name: count for name, count in category_stats}
    total_value = db.query(func.sum(Asset.purchase_price)).scalar() or 0
    warranty_deadline = date.today() + timedelta(days=30)
    expiring_warranty = (
        db.query(Asset)
        .filter(Asset.warranty_date <= warranty_deadline, Asset.warranty_date >= date.today())
        .count()
    )
    return {
        "total_assets": total_assets,
        "status_count": status_count,
        "category_count": category_count,
        "total_value": float(total_value),
        "expiring_warranty": expiring_warranty,
    }


@router.get("/stats/by-department", tags=["数据统计"])
def get_assets_by_department(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """按部门统计资产"""
    stats = (
        db.query(Department.name, func.count(Asset.id))
        .outerjoin(Asset, Asset.department_id == Department.id)
        .group_by(Department.id)
        .all()
    )
    return [{"department": name, "count": count} for name, count in stats]


# ========== 资产 CRUD ==========

@router.get("/", response_model=AssetListResponse)
def list_assets(
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    name: Optional[str] = Query(None, description="资产名称"),
    category_id: Optional[int] = Query(None, description="分类ID"),
    status: Optional[str] = Query(None, description="状态"),
    department_id: Optional[int] = Query(None, description="部门ID"),
    brand: Optional[str] = Query(None, description="品牌"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取资产列表"""
    query = db.query(Asset)
    if name:
        query = query.filter(Asset.name.contains(name))
    if category_id:
        query = query.filter(Asset.category_id == category_id)
    if status:
        query = query.filter(Asset.status == status)
    if department_id:
        query = query.filter(Asset.department_id == department_id)
    if brand:
        query = query.filter(Asset.brand.contains(brand))
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return AssetListResponse(total=total, items=items)


@router.get("/{asset_id}", response_model=AssetDetailResponse)
def get_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取资产详情"""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    result = {
        "id": asset.id,
        "asset_code": asset.asset_code,
        "name": asset.name,
        "category_id": asset.category_id,
        "brand": asset.brand,
        "model": asset.model,
        "serial_number": asset.serial_number,
        "mac_address": asset.mac_address,
        "ip_address": asset.ip_address,
        "purchase_date": asset.purchase_date,
        "purchase_price": asset.purchase_price,
        "warranty_date": asset.warranty_date,
        "department_id": asset.department_id,
        "user_id": asset.user_id,
        "location": asset.location,
        "status": asset.status,
        "remark": asset.remark,
        "created_at": asset.created_at,
        "updated_at": asset.updated_at,
        "configuration": None,
    }
    if asset.configuration:
        result["configuration"] = {
            "id": asset.configuration.id,
            "asset_id": asset.configuration.asset_id,
            "cpu": asset.configuration.cpu,
            "memory": asset.configuration.memory,
            "storage": asset.configuration.storage,
            "os": asset.configuration.os,
            "screen_size": asset.configuration.screen_size,
            "other_config": asset.configuration.other_config,
            "created_at": asset.configuration.created_at,
            "updated_at": asset.configuration.updated_at,
        }
    return result


@router.post("/", response_model=AssetResponse, status_code=201)
def create_asset(
    asset_in: AssetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """创建资产"""
    existing = db.query(Asset).filter(Asset.asset_code == asset_in.asset_code).first()
    if existing:
        raise HTTPException(status_code=400, detail="资产编码已存在")
    asset_data = asset_in.model_dump(exclude={"configuration"})
    asset = Asset(**asset_data)
    db.add(asset)
    db.flush()
    if asset_in.configuration:
        config = AssetConfiguration(asset_id=asset.id, **asset_in.configuration.model_dump())
        db.add(config)
    db.commit()
    db.refresh(asset)
    return asset


@router.put("/{asset_id}", response_model=AssetResponse)
def update_asset(
    asset_id: int,
    asset_in: AssetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """更新资产"""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    update_data = asset_in.model_dump(exclude={"configuration"}, exclude_unset=True)
    for field, value in update_data.items():
        setattr(asset, field, value)
    if asset_in.configuration is not None:
        if asset.configuration:
            config_data = asset_in.configuration.model_dump(exclude_unset=True)
            for field, value in config_data.items():
                setattr(asset.configuration, field, value)
        else:
            config = AssetConfiguration(asset_id=asset.id, **asset_in.configuration.model_dump())
            db.add(config)
    db.commit()
    db.refresh(asset)
    return asset


@router.delete("/{asset_id}", response_model=MessageResponse)
def delete_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """删除资产"""
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")

    # 先删除关联数据
    db.query(AssetConfiguration).filter(AssetConfiguration.asset_id == asset_id).delete()
    db.query(AssetMaintenance).filter(AssetMaintenance.asset_id == asset_id).delete()
    db.query(AssetRecord).filter(AssetRecord.asset_id == asset_id).delete()
    db.delete(asset)
    db.commit()
    return MessageResponse(message="资产删除成功")


# ========== 资产分类 ==========

@router.get("/categories/list", response_model=list[AssetCategoryResponse])
def list_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取分类列表"""
    return db.query(AssetCategory).all()


@router.post("/categories/", response_model=AssetCategoryResponse, status_code=201)
def create_category(
    category_in: AssetCategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """创建分类"""
    category = AssetCategory(**category_in.model_dump())
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.put("/categories/{category_id}", response_model=AssetCategoryResponse)
def update_category(
    category_id: int,
    category_in: AssetCategoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """更新分类"""
    category = db.query(AssetCategory).filter(AssetCategory.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="分类不存在")
    update_data = category_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(category, field, value)
    db.commit()
    db.refresh(category)
    return category


@router.delete("/categories/{category_id}", response_model=MessageResponse)
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """删除分类"""
    category = db.query(AssetCategory).filter(AssetCategory.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="分类不存在")
    db.delete(category)
    db.commit()
    return MessageResponse(message="分类删除成功")


# ========== 资产流转记录 ==========

@router.get("/{asset_id}/records/", response_model=list[AssetRecordResponse])
def list_asset_records(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取资产流转记录"""
    return db.query(AssetRecord).filter(AssetRecord.asset_id == asset_id).all()


@router.post("/records/", response_model=AssetRecordResponse, status_code=201)
def create_asset_record(
    record_in: AssetRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """创建资产流转记录"""
    asset = db.query(Asset).filter(Asset.id == record_in.asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    record = AssetRecord(**record_in.model_dump(), operator_id=current_user.id)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


# ========== 维护记录 ==========

@router.get("/{asset_id}/maintenance/", response_model=list[AssetMaintenanceResponse])
def list_maintenance_records(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取资产维护记录"""
    return db.query(AssetMaintenance).filter(AssetMaintenance.asset_id == asset_id).all()


@router.post("/maintenance/", response_model=AssetMaintenanceResponse, status_code=201)
def create_maintenance_record(
    record_in: AssetMaintenanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """创建维护记录"""
    asset = db.query(Asset).filter(Asset.id == record_in.asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    record = AssetMaintenance(**record_in.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
