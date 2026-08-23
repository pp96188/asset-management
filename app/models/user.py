from sqlalchemy import Column, String, Integer, Boolean, ForeignKey
from sqlalchemy.orm import relationship

from .base import BaseModel


class Department(BaseModel):
    """部门表"""
    __tablename__ = "departments"

    name = Column(String(50), nullable=False, comment="部门名称")
    parent_id = Column(Integer, ForeignKey("departments.id"), comment="上级部门ID")
    manager_id = Column(Integer, ForeignKey("users.id"), comment="部门负责人ID")
    description = Column(String(200), comment="部门描述")

    # 关联关系 - 显式指定 foreign_keys 消除歧义
    users = relationship("User", back_populates="department", foreign_keys="[User.department_id]")
    assets = relationship("Asset", back_populates="department", foreign_keys="[Asset.department_id]")


class User(BaseModel):
    """用户表"""
    __tablename__ = "users"

    username = Column(String(50), unique=True, nullable=False, comment="用户名")
    password_hash = Column(String(200), nullable=False, comment="密码哈希")
    real_name = Column(String(50), nullable=False, comment="真实姓名")
    email = Column(String(100), comment="邮箱")
    phone = Column(String(20), comment="手机号")
    department_id = Column(Integer, ForeignKey("departments.id"), comment="部门ID")
    role = Column(String(20), default="user", comment="角色(admin/user)")
    is_active = Column(Boolean, default=True, comment="是否启用")

    # 关联关系 - 显式指定 foreign_keys 消除歧义
    department = relationship("Department", back_populates="users", foreign_keys=[department_id])
    assets = relationship("Asset", back_populates="user", foreign_keys="[Asset.user_id]")
