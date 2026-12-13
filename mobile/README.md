# Human Harness 移动端

手机底栏切换对话、预览和交接。点左上角打开历史，点输入框里的本地规划配置自己的 HTTPS Chat Completions 服务。手机上的 localhost 指向手机本身。未配置 API 时可离线调整部分尺寸和器件。API Key 只在当前进程使用，草稿保存在设备本地。

所有模块核对完成后点分享 ZIP，选择文件应用或其他接收方。ZIP 副本保留在系统缓存中，可能包含项目描述和串口记录。手机端没有连接 USB 烧录或控制机床的能力。

## 从仓库构建

使用 Node 22.12+，在仓库根目录运行 npm ci 和 npm run mobile:sync。后一条命令重新生成 dist-mobile 并同步到两个原生工程。请在 Gradle 构建前完成同步。

- Android 使用 JDK 21、Android SDK 36 和 Build Tools 35。进入 android 后运行 gradlew.bat assembleDebug 或 bash gradlew assembleDebug。测试包在 app/build/outputs/apk/debug/。
- iOS 使用安装了 Xcode 的 Mac，打开 ios/App/App.xcodeproj。选择 App scheme 和模拟器，等待 Swift Package Manager 下载依赖。真机需要在 Signing & Capabilities 中选择开发团队和自己的唯一 Bundle ID。独立 Xcode 工程压缩包里已经包含前端资源和两个插件的本地 Swift 源码，解压后保留目录结构。
- macOS 在 Mac 上运行 npm run mac:package，输出在 dist-desktop/workspace。对外分发需要另行签名和公证。

## 冒烟测试

1. 载入阳台温湿度站，核对 Pico 和 SHT31 的四根连线。勾选 CNC 核对。
2. 在对话里发送「外壳宽改为 60」，检查 3D 打印页显示 55 mm → 60 mm。
3. 打开历史，撤销再重做，检查 CNC 保持核对。
4. 核对其余模块，分享 ZIP，解压检查 START.md、firmware/firmware.ino、assembly.json、print.stl、cnc.svg。
