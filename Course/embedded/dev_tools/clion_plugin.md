# CLion 嵌入式调试插件 (Embedded Debug Tools)

**专为 JetBrains CLion 打造的嵌入式高速无干扰实时变量监视、实时示波器、外设寄存器监视与实时日志调试套件（插件名：Embedded Monitor）。**

无需像传统调试器那样命中断点暂停 MCU，插件通过 SWD/JTAG 后台内存访问（或搭配 SEGGER RTT / UART 数据流）在机器人全速运行态下实现实时看数、调参、画波与故障现场定位，并与 CLion 原生 GDB 调试会话和平共存。

---

## 一、环境与支持范围

- **IDE 版本**：JetBrains CLion `2026.2+`
- **目标芯片**：取决于openocd
- **调试探针**：同上
- **操作系统**：
  - **Windows**：官方 Standalone 安装包已内置编译好的 Rust Agent，**开箱即用，无需安装 Rust 环境**。
  - **Linux / macOS**：可通过源码自行编译本地 Agent 后使用。

---

## 二、安装与更新

### 方式一：添加插件仓库在线安装与自动更新（推荐，Windows）

1. 打开 CLion 设置：**Settings**（`Ctrl+Alt+S`）→ **Plugins**。
2. 点击右上角齿轮图标 ⚙️ → **Manage Plugin Repositories...**。
3. 点击 `+` 添加插件仓库地址并确认：
   ```text
   https://github.com/zhou-ee/Embedded-Debug-tools/releases/latest/download/updatePlugins.xml
   ```
4. 切回 **Marketplace** 标签页，搜索 **Embedded Monitor** 并点击 **Install**，安装完成后重启 CLion。
5. 后续发布新版本时，CLion 会自动通过该仓库推送更新提示。

### 方式二：离线 ZIP 包安装（Install Plugin from Disk）

1. 前往 [GitHub Releases](https://github.com/zhou-ee/Embedded-Debug-tools/releases) 下载最新版本的 `embedded-debug-plugin-<版本号>-standalone.zip`。
2. 在 CLion 中打开 **Settings** → **Plugins** → 齿轮图标 ⚙️ → **Install Plugin from Disk...**。
3. 选中下载的 `.zip` 文件，安装并重启 CLion。

> 若此前通过磁盘安装包安装，希望后续自动更新，按方式一添加插件仓库并在更新来源中选中该仓库即可。

## 三、关键前置配置（OpenOCD 共存必读）

插件默认采用 **OpenOCD `attach-only`** 模式，通过 OpenOCD 的 Tcl RPC 端口（默认 `6666`）后台读内存，从而与 CLion 原生 GDB（3333 端口）并行工作，**不抢占物理探针**。

::: warning 必须开启 OpenOCD Tcl 端口
CLion 启动 OpenOCD 时默认会禁用 Tcl RPC 端口。请务必在你工程所使用的板级 `.cfg` 文件末尾添加一行：

```tcl
tcl_port 6666
```
:::

### 插件设置入口

在 **Settings → Tools → Embedded Monitor** 中可按分组调整配置：

- **连接与探针**：选择采样后端（`openocd` / `probe-rs` / `sim`）、刷新/固定 USB 探针序列号、配置 OpenOCD 路径与 Tcl 端口、勾选「调试中自动切换为 OpenOCD attach-only」与「断点暂停时挂起高频轮询」，并可直接点击 **连接诊断…** 查看当前调试会话、探针与 ELF 状态。
- **示波器与采样参数**：SWD 时钟、默认示波采样率、RTT 单次读取上限（默认 128 字节，须为 4–256 之间的 4 字节倍数）及实时变量刷新率。
- **固件与符号表 (ELF)**：默认自动从 CMake File API 与构建目录探测最新 ELF，也可手动指定覆盖路径。
- **AI / MCP 权限**：控制是否允许外部 AI 客户端通过 CLion 内置 MCP Server 只读采样数据或执行受控调试操作。

---

## 四、核心功能使用指南

安装后，底部状态栏常驻 `EM [...]` 状态指示器，点击可弹出快捷菜单，一键打开四大工具窗口、连接/断开引擎或进入连接诊断与设置。

### 1. 实时变量监视（EmbeddedLiveWatch）

1. 在 CLion 中照常启动 OpenOCD 嵌入式调试会话（或点击监视窗左侧工具栏的启动按钮直连）。
2. 在 C/C++ 编辑器中，右键任意全局/静态变量、结构体成员链（如 `g_chassis.state.vx`）或指针，选择 **Embedded Monitor → 添加到实时变量监视**。
   - 也可在顶部输入框直接键入表达式（如 `a.b.c`、`float @ 0x20000000`、`0x20000000:u32`）按 `Enter` 添加，或点击左侧 **从符号树添加…** 搜索勾选。
3. **常用操作**：
   - 勾选行首复选框控制是否参与运行态自动刷新（支持 **2 / 5 / 10 / 15 Hz**）。
   - 双击标量值直接写入目标内存（写入后自动回读校验）。
   - 右键变量可切换显示格式（十六进制/十进制/浮点等）、**以数组查看指针**、**添加 DWT 硬件数据观察点**（读写命中即停机）或 **固定到调参列表**。
   - 复杂 C 表达式（强转、函数调用等）在命中断点时自动复用 CLion 原生 GDB 求值；若结果为有效指针，还会自动升级为固定地址运行态实时监视。
4. **实用工具（左侧工具栏 ELF 菜单）**：
   - **调参列表**：集中保存常用调参变量，打开自动全量读取，支持逐项写入并回读校验，跨构建自动按 ELF 重定位地址。
   - **构建产物 Flash / RAM 对比**：对比两个 ELF（或冻结当前版本为基线，重新编译后一键重读），逐节高亮展示 Flash / RAM 增减字节数。

### 2. 实时示波器（EmbeddedScope）

1. 在代码编辑器或实时监视树中右键标量变量 → **添加到示波器**（或点击示波器底部 `+ 添加通道`）。
2. 在工具栏第二行选择 **数据源**：
   - **SWD 轮询**：无需修改任何下位机代码，开箱即用。
   - **RTT 推送（推荐高速多通道）**：配合固件 [PYRo EDT 示波模块](/PYRo-uCtrl-Unity/Debug/EDT)，通过 SEGGER RTT 4 样本批量帧稳定达到 **1000 Hz** 多通道同步采样，并同步接收固件实时日志。
   - **UART (COM 口)**：通过串口接收示波与日志流。
3. 点击工具栏 **开始采样**，顶部可切换采样率，第二行可切换曲线策略（连线 / 散点 / 阶梯 / 平滑）、**叠加 / 分区多图** 以及 **变量横轴**（如以固件 tick 作为 X 轴）。
4. 底部通道胶囊支持：左键显隐、右键改颜色/改解码格式/分配分区/自适应 Y 轴、点击 `×` 移除；所有链路缺样、RTT 慢排空及引擎错误均汇总展示在底部状态栏。

#### 示波器常用交互与快捷键

| 操作 / 快捷键 | 功能说明 |
| --- | --- |
| 鼠标滚轮 / `Shift + 滚轮` | 围绕光标横向缩放时间轴 / 纵向缩放幅值（鼠标移至 Y 轴刻度区直接滚轮亦可纵缩） |
| 鼠标左键拖拽 | 平移波形视窗（横向平移内置垂直死区，避免误关自动量程） |
| `Shift + 左键拖拽` | 框选**共享时间选区**（供 FFT、CSV 导出、诊断记录与 MCP 共用） |
| `Alt + 左键单击` | 放置标记游标 A，悬停自动测算 `dt`、频率 `f = 1/dt` 及各通道 `dV` |
| 双击画布 / `R` / `Home` | 回到实时跟随（Follow Latest）并恢复自动量程 |
| `Space` | 暂停 / 恢复波形画面刷新（冻结观察） |
| `Esc` | 清除固定游标 A 与当前时间选区 |
| `G` / `+` / `-` / `←` / `→` | 切换网格线 / 缩放时间窗口 / 左右步进平移 |

#### 进阶分析工具

- **FFT 频谱分析**：点击工具栏频谱图标，支持对当前视窗或时间选区做单边幅值 FFT，自动列出 Top 5 峰值并支持图表悬停读数与点击选峰联动。
- **事件时间线与故障现场**：点击时钟图标展开时间线，自动记录断点、DWT 观察点、暂停/恢复与 Cortex-M HardFault 现场（含 `CFSR/HFSR/MMFAR/BFAR` 与异常栈 PC 源码跳转）。
- **导出与诊断记录（`⋮` 更多菜单）**：支持导出选区/视窗/全量缓冲 CSV，保存或回放本地诊断记录（支持双通道延迟估算与两条记录对比），以及打开 **连接诊断** 与 **MCP 自检**。

### 3. 外设寄存器实时监视（EmbeddedRegisters）

1. 打开右侧 **EmbeddedRegisters** 窗口，插件会自动匹配工程关联的 CMSIS-SVD 文件（也可点击 **加载 SVD** 手动选择 `.svd` / `.xml`）。
2. 左侧支持外设与寄存器实时过滤（`Ctrl+F` 聚焦搜索），仅勾选需要观测的寄存器即可按 **1–10 Hz** 轮询，节省 SWD 带宽。
3. 右侧实时切片显示各 **位域（Bitfield）** 数值与枚举含义；点击 **修改数值** 或双击位域可写入总线值，弹窗默认按十进制解析并支持 `0x` 十六进制与 `0b` 二进制，同时实时预览 Hex / Dec / Bin 解析结果，防止误写硬件寄存器。

### 4. 实时日志（EmbeddedLog）

- 展开底部 **EmbeddedLog** 窗口，实时查看固件 RTT / UART 通道及底层 Agent 日志。
- 支持按关键字（如 `[RTT]`、`[UART]`）实时过滤、自动滚动开关、多选行与 `Ctrl+C` / 右键复制。

### 5. 搭配 AI 客户端（MCP 协同，可选）

在 CLion 开启内置 **MCP Server** 后，可将 Codex、Claude Code 等客户端接入当前工程，让 AI 直接调用 `embedded_scope_status` / `embedded_scope_read` / `embedded_scope_capture` / `embedded_watch_read` 自动抓波、配置边沿触发录制、分析超调/振荡/延迟并保存诊断记录。
- 本项目只读数据访问默认开启，可在设置页关闭。
- 启动调试、断点控制、变量写入三项高危权限默认关闭，可在 **Settings → Tools → Embedded Monitor** 按需勾选并通过 **MCP 自检…** 核验状态。

---

## 五、常见问题排查

| 现象 | 排查要点 |
| --- | --- |
| 启动调试后插件提示无法连接 OpenOCD | 检查板级 `.cfg` 末尾是否添加了 `tcl_port 6666`，并在「连接诊断」中确认 OpenOCD 处于运行状态与端口一致。 |
| 添加变量时提示找不到符号或类型异常 | 确认工程为带 DWARF 调试信息的构建（`-g`），并在监视窗 ELF 菜单检查当前加载的 `.elf` 是否与刚烧录的固件一致。 |
| 示波器切到 **RTT 推送** 后无波形 | 确认固件已开启 `EDT_DEBUG_EN=1` 与 `DEBUG_MODE=1` 且运行了 `pyro_edt_task`（详见 [EDT 示波模块](/PYRo-uCtrl-Unity/Debug/EDT)），并确认已在示波器中添加了有效通道。 |
| 使用 `probe-rs` 后端时与 CLion 调试冲突 | 在设置中保持勾选「调试中自动切换为 OpenOCD attach-only」，调试会话启动后插件会自动让出物理探针并切换为 OpenOCD 共存模式。 |
