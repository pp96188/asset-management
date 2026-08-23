from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
import traceback

from ..core.database import get_db
from ..models.asset import Asset, AssetConfiguration
from ..models.user import User

router = APIRouter(prefix="/collect", tags=["设备采集"])


@router.post("")
def collect_device_info(
    device_info: dict,
    db: Session = Depends(get_db),
    token: Optional[str] = Query(None),
):
    """接收设备上报的信息，自动创建或更新资产"""
    try:
        current_user = None
        if token:
            try:
                from ..core.security import decode_access_token
                payload = decode_access_token(token)
                user_id = payload.get("sub")
                if user_id:
                    current_user = db.query(User).filter(User.id == int(user_id)).first()
            except Exception:
                pass

        asset_code = device_info.get("asset_code", "")
        if not asset_code:
            import time
            asset_code = f"AUTO-{int(time.time())}"

        asset = db.query(Asset).filter(Asset.asset_code == asset_code).first()
        if asset:
            # 更新已有资产
            if asset.configuration:
                for key in ["cpu", "memory", "storage", "os", "screen_size", "other_config"]:
                    if key in device_info and device_info[key]:
                        setattr(asset.configuration, key, device_info[key])
            else:
                config = AssetConfiguration(
                    asset_id=asset.id,
                    cpu=device_info.get("cpu"),
                    memory=device_info.get("memory"),
                    storage=device_info.get("storage"),
                    os=device_info.get("os"),
                    screen_size=device_info.get("screen_size"),
                    other_config=device_info.get("other_config"),
                )
                db.add(config)
            if device_info.get("brand"):
                asset.brand = device_info["brand"]
            if device_info.get("model"):
                asset.model = device_info["model"]
            if device_info.get("serial_number"):
                asset.serial_number = device_info["serial_number"]
            if device_info.get("mac_address"):
                asset.mac_address = device_info["mac_address"]
            if device_info.get("name"):
                asset.name = device_info["name"]
            is_new = False
        else:
            # 创建新资产
            asset = Asset(
                asset_code=asset_code,
                name=device_info.get("name", device_info.get("hostname", asset_code)),
                brand=device_info.get("brand"),
                model=device_info.get("model"),
                serial_number=device_info.get("serial_number"),
                mac_address=device_info.get("mac_address"),
                status="闲置",
                user_id=current_user.id if current_user else None,
            )
            db.add(asset)
            db.flush()
            config = AssetConfiguration(
                asset_id=asset.id,
                cpu=device_info.get("cpu"),
                memory=device_info.get("memory"),
                storage=device_info.get("storage"),
                os=device_info.get("os"),
                screen_size=device_info.get("screen_size"),
                other_config=device_info.get("other_config"),
            )
            db.add(config)
            is_new = True

        db.commit()
        db.refresh(asset)
        return {
            "message": "设备信息采集成功",
            "asset_id": asset.id,
            "asset_code": asset.asset_code,
            "is_new": is_new,
        }

    except Exception as e:
        print(f"[collect] 错误: {traceback.format_exc()}")
        return {"message": f"采集失败: {str(e)}", "error": str(e)}


@router.get("/status")
def collect_status():
    """获取设备采集状态"""
    return {"status": "ok", "message": "设备采集服务运行正常"}
