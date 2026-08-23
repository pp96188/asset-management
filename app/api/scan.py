from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import time
import uuid

router = APIRouter(prefix="/scan", tags=["扫码同步"])

# 内存存储扫码会话（生产环境建议用 Redis）
scan_sessions = {}


class ScanSession(BaseModel):
    session_id: str
    sn_code: Optional[str] = None
    status: str = "waiting"  # waiting / scanned / confirmed
    created_at: float
    device_info: Optional[dict] = None


class ScanSubmit(BaseModel):
    session_id: str
    sn_code: str
    device_info: Optional[dict] = None


@router.post("/create")
def create_session():
    """电脑端创建扫码会话，返回 session_id"""
    session_id = str(uuid.uuid4())[:8]
    scan_sessions[session_id] = ScanSession(
        session_id=session_id,
        created_at=time.time(),
    )
    return {"session_id": session_id}


@router.get("/status/{session_id}")
def get_session_status(session_id: str):
    """电脑端轮询：检查手机是否已扫码"""
    session = scan_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    # 清理超过 5 分钟的会话
    if time.time() - session.created_at > 300:
        del scan_sessions[session_id]
        raise HTTPException(status_code=410, detail="会话已过期")

    return {
        "session_id": session.session_id,
        "status": session.status,
        "sn_code": session.sn_code,
        "device_info": session.device_info,
    }


@router.post("/submit")
def submit_scan(req: ScanSubmit):
    """手机端提交扫码结果"""
    session = scan_sessions.get(req.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    session.sn_code = req.sn_code
    session.device_info = req.device_info
    session.status = "scanned"

    return {"message": "扫码结果已提交", "sn_code": req.sn_code}


@router.get("/url/{session_id}")
def get_scan_url(session_id: str):
    """获取手机扫码页面的 URL"""
    return {"url": f"/mobile-scan?session={session_id}"}
