"""启动脚本"""
import sys
import uvicorn


def main():
    """主函数"""
    print("=" * 50)
    print("IT 资产管理系统")
    print("=" * 50)
    
    # 检查命令行参数
    if len(sys.argv) > 1:
        command = sys.argv[1]
        
        if command == "init":
            # 初始化数据
            from app.init_data import init_all_data
            init_all_data()
        elif command == "run":
            # 启动服务
            print("\n启动服务中...")
            print("API 文档: http://localhost:8000/docs")
            print("按 Ctrl+C 停止服务")
            print("=" * 50)
            uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
        else:
            print(f"未知命令: {command}")
            print("可用命令:")
            print("  python run.py init   - 初始化数据")
            print("  python run.py run    - 启动服务")
    else:
        # 默认启动服务
        print("\n启动服务中...")
        print("API 文档: http://localhost:8000/docs")
        print("按 Ctrl+C 停止服务")
        print("=" * 50)
        uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)


if __name__ == "__main__":
    main()
