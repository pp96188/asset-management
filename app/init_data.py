"""初始化数据库数据"""
from sqlalchemy.orm import Session

from .core.database import SessionLocal
from .core.security import get_password_hash
from .models.user import User, Department
from .models.asset import AssetCategory


def init_departments(db: Session):
    """初始化部门数据"""
    departments = [
        {"name": "信息技术部", "description": "IT部门"},
        {"name": "行政部", "description": "行政管理部门"},
        {"name": "财务部", "description": "财务部门"},
        {"name": "人力资源部", "description": "人事部门"},
        {"name": "市场部", "description": "市场营销部门"},
    ]
    
    for dept_data in departments:
        existing = db.query(Department).filter(Department.name == dept_data["name"]).first()
        if not existing:
            department = Department(**dept_data)
            db.add(department)
    
    db.commit()
    print("✓ 部门数据初始化完成")


def init_admin_user(db: Session):
    """初始化管理员用户"""
    admin = db.query(User).filter(User.username == "admin").first()
    if admin:
        # 强制更新密码哈希，解决加密库切换问题
        admin.password_hash = get_password_hash("admin123")
        db.commit()
        print("✓ 管理员密码已更新 (用户名: admin, 密码: admin123)")
    else:
        admin = User(
            username="admin",
            password_hash=get_password_hash("admin123"),
            real_name="系统管理员",
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.commit()
        print("✓ 管理员用户创建成功 (用户名: admin, 密码: admin123)")


def init_asset_categories(db: Session):
    """初始化资产分类数据"""
    categories = [
        # 大类
        {"id": 1, "name": "电脑", "icon": "computer", "description": "电脑大类"},
        {"id": 2, "name": "手机", "icon": "phone", "description": "手机大类"},
        {"id": 3, "name": "网络设备", "icon": "network", "description": "网络设备大类"},
        {"id": 4, "name": "打印设备", "icon": "printer", "description": "打印设备大类"},
        # 电脑子类
        {"id": 5, "name": "台式电脑", "parent_id": 1, "icon": "desktop", "description": "台式电脑"},
        {"id": 6, "name": "笔记本电脑", "parent_id": 1, "icon": "laptop", "description": "笔记本电脑"},
        {"id": 7, "name": "平板电脑", "parent_id": 1, "icon": "tablet", "description": "平板电脑"},
        # 手机子类
        {"id": 8, "name": "智能手机", "parent_id": 2, "icon": "smartphone", "description": "智能手机"},
        {"id": 9, "name": "功能手机", "parent_id": 2, "icon": "featurephone", "description": "功能手机"},
        # 网络设备子类
        {"id": 10, "name": "路由器", "parent_id": 3, "icon": "router", "description": "路由器"},
        {"id": 11, "name": "交换机", "parent_id": 3, "icon": "switch", "description": "交换机"},
        {"id": 12, "name": "防火墙", "parent_id": 3, "icon": "firewall", "description": "防火墙"},
        {"id": 13, "name": "无线AP", "parent_id": 3, "icon": "wifi", "description": "无线AP"},
        # 打印设备子类
        {"id": 14, "name": "激光打印机", "parent_id": 4, "icon": "laser_printer", "description": "激光打印机"},
        {"id": 15, "name": "喷墨打印机", "parent_id": 4, "icon": "inkjet_printer", "description": "喷墨打印机"},
        {"id": 16, "name": "复印机", "parent_id": 4, "icon": "copier", "description": "复印机"},
        {"id": 17, "name": "碎纸机", "parent_id": 4, "icon": "shredder", "description": "碎纸机"},
    ]
    
    for cat_data in categories:
        existing = db.query(AssetCategory).filter(AssetCategory.id == cat_data["id"]).first()
        if not existing:
            category = AssetCategory(**cat_data)
            db.add(category)
    
    db.commit()
    print("✓ 资产分类数据初始化完成")


def init_all_data():
    """初始化所有数据"""
    print("=" * 50)
    print("开始初始化数据...")
    print("=" * 50)
    
    db = SessionLocal()
    try:
        init_departments(db)
        init_admin_user(db)
        init_asset_categories(db)
        
        print("=" * 50)
        print("数据初始化完成！")
        print("=" * 50)
        print("\n默认管理员账号:")
        print("  用户名: admin")
        print("  密  码: admin123")
        print("\n请登录后修改默认密码！")
    finally:
        db.close()


if __name__ == "__main__":
    init_all_data()
