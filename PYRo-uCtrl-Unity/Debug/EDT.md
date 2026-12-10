Version<Badge type="tip" text="1.0.0"/>  
File<Badge type="info" text="edt_rtt.h"/><Badge type="info" text="edt_rtt.cpp"/><Badge type="info" text="edt_scope.h"/><Badge type="info" text="edt_scope.cpp"/><Badge type="info" text="pyro_edt_task.cpp"/>

# PYRo EDT 示波

**基于 SEGGER RTT 的高速批量示波与实时日志下位机模块**

EDT（Embedded Debug Tools）下位机模块位于 `PYRo/Debug/EDT`，基于 [SEGGER RTT](/Course/embedded/third_party/rtt) 构建，配合 [CLion 嵌入式调试插件](/Course/embedded/dev_tools/clion_plugin) 的 **RTT 推送** 数据源，在不占用任何 UART/USB 外设的前提下实现最高 **1000 Hz**、最多 **8 通道** 的同步示波采样与实时日志输出。

> 前置知识：了解 [SEGGER RTT 基本原理](/Course/embedded/third_party/rtt) 与 [CLion 嵌入式调试插件配置](/Course/embedded/dev_tools/clion_plugin)

---

## Part 1: 架构与核心机制

### 1. 模块组成

| 文件 | 职责 |
| --- | --- |
| `edt_rtt.h` / `edt_rtt.cpp` | `pyro::edt_rtt_t` 单例封装 `SEGGER_RTT`，固定配置 3 个专用缓冲区并全部使用 `SEGGER_RTT_MODE_NO_BLOCK_SKIP` 非阻塞整帧跳过模式 |
| `edt_scope.h` / `edt_scope.cpp` | `pyro::edt_scope_t` 单例实现协议组帧（复用 `pyro_crc` 的 CRC16）、4 样本批量打包、下行控制命令解析、主机保活超时与内存安全读取 |
| `pyro_edt_task.cpp` | FreeRTOS 采样任务入口，使用 `vTaskDelayUntil` 以 1 ms（1000 Hz）周期驱动 `edt_scope_t::instance().task()` |

### 2. RTT 通道与帧设计

- **专用通道隔离**：
  - `Up 1 (EDT_SCOPE, 8192 B)`：上传示波数据帧与配置通告帧；
  - `Up 2 (EDT_LOG, 512 B)`：上传实时文本日志帧；
  - `Down 1 (EDT_CTRL, 256 B)`：接收上位机下发的通道选择（`SELECT`）与保活心跳（`HEARTBEAT`）；
  - `Up 0 (Terminal)` 保持空闲，不与常规 `SEGGER_RTT_printf` 冲突。
- **4 样本批量帧（`SCOPE_BATCH`）**：每积累 4 拍样本合批打包为一帧，显著降低 RTT 帧头、CRC 校验与主机 SWD 轮询频率，便于在 1 kHz 多通道下维持低丢包。
- **零 Flash 初始数据开销**：`edt_rtt_t` 与 `edt_scope_t` 单例均位于 `.bss` 段，无堆分配。

### 3. 两种采样模式

| 模式 | 初始化方式 | 特点 |
| --- | --- | --- |
| **动态通道模式（默认推荐）** | `scope.init(1000u, 0u)`（`ch_count = 0`） | **无需改动下位机代码**。上位机插件通过 `EDT_CTRL` 动态下发目标变量地址、位宽与采样率，下位机按周期自动读取上传 |
| **固定通道绑定模式** | `scope.init(rate_hz, ch_count)`（`1..8`） | 下位机通过 `bind_channel(idx, &var)` 绑定 `float` 指针，或直接调用 `set_channel(idx, val)` 灌入数值 |

### 4. 内存安全与链路鲁棒性

- **地址白名单校验（`edt_scope_address_valid`）**：为防止上位机下发非法地址触发 HardFault，下位机在写入动态通道前会校验目标地址与长度。默认弱函数覆盖 STM32H723 的 `DTCMRAM` / `RAM_D1` / `RAM_D2` / `RAM_D3` / `FLASH` / `ITCMRAM` 区间，其他型号芯片可重写该弱函数。
- **原子读取防撕裂（`edt_scope_read_target`）**：对齐的 2/4 字节按单次总线字访问读取；对齐的 8 字节变量（`double` / `int64_t` / `uint64_t`）在极短 `PRIMASK` 临界区内连读双字，避免高优先级任务或 ISR 抢占造成 64 位撕裂毛刺。
- **主机断连静默保护**：超过 `HOST_TIMEOUT_MS`（6000 ms）未收到主机控制帧或心跳时自动停止采样并静默，减少无意义的 RTT 拷贝；主机重新下发命令或心跳后立即恢复。
- **ELF 诊断符号**：导出 `edt_rtt_init_status`、`edt_scope_dropped_frames`、`edt_log_dropped_frames`，供上位机或脚本实时监控初始化与丢帧计数。

---

## Part 2: 快速使用

### 1. 在工程中启用 EDT 任务

确认根目录 `CMakeLists.txt` 已引入 `third_party/SEGGER_RTT` 且 `DEBUG_MODE=1`，然后在对应机器人或板级的 `CMakeLists.txt` 中向 `PYRo` 添加编译宏 `EDT_DEBUG_EN=1`：

```cmake
target_compile_definitions(PYRo PUBLIC
    EDT_DEBUG_EN=1
)
```

启用后，`PYRo/Debug/Debug_task.cpp` 中的 `start_debug_task` 会自动创建 `pyro_edt_task`（栈大小 `384` words，优先级 `tskIDLE_PRIORITY + 1`），以动态模式 `scope.init(1000u, 0u)` 启动。

### 2. 在 CLion 中开启 RTT 示波

1. 确保板级 OpenOCD `.cfg` 末尾已配置 `tcl_port 6666`，并启动 CLion 调试会话。
2. 打开底部 **EmbeddedScope** 示波器窗口，将「数据源」切换为 **RTT 推送**。
3. 在代码编辑器或实时变量监视中右键需要观测的变量 → **添加到示波器**（最多 8 通道）。
4. 选择采样率（支持 `100 / 200 / 500 / 1000 Hz`）并点击 **开始采样**，即可查看高帧率波形。

### 3. 发送实时日志（可选）

EDT 同时提供非阻塞日志接口，发送内容会实时显示在 CLion 的 **EmbeddedLog** 窗口中：

```cpp
#include "edt_scope.h"

// C++ 单例接口（也可在 C 文件中使用 edt_log_send / edt_scope_host_link_down）
auto &scope = pyro::edt_scope_t::instance();
if (!scope.is_host_link_down()) {
    scope.send_log("chassis balance init ok");
}
```

### 4. 非 STM32H723 芯片移植提示

若目标板不是 STM32H723，在板级代码中重写弱函数 `edt_scope_address_valid()` 以匹配对应芯片的 RAM/FLASH 地址空间即可：

```cpp
extern "C" int edt_scope_address_valid(uint32_t addr, uint32_t size)
{
    if (size == 0u || addr > UINT32_MAX - size) {
        return 0;
    }
    const uint32_t end = addr + size;
    // 示例：按目标 MCU 链接脚本填写合法 SRAM / FLASH 区间
    return (addr >= 0x20000000u && end <= 0x20020000u) ? 1 : 0;
}
```

---

## Q&A

**Q1：切换为「RTT 推送」后没有波形数据？**  
请依次检查：
1. 是否同时满足 `DEBUG_MODE=1`、`EDT_DEBUG_EN=1` 且链接了 `SEGGER_RTT`；
2. FreeRTOS 时基 `configTICK_RATE_HZ` 是否为 `1000`（`pyro_edt_task.cpp` 有静态断言要求）；
3. 实时日志窗口是否提示找到了 `_SEGGER_RTT` 与 `EDT_SCOPE` 通道，或在监视窗查看 `edt_rtt_init_status` 是否为 `0`。

**Q2：上位机添加通道后报错 `BAD_ADDR`？**  
通常是目标芯片的内存地址范围超出默认 STM32H723 白名单（或变量位于非常规内存段），按上文重写 `edt_scope_address_valid()` 即可。

**Q3：在已有代码里调用 `SEGGER_RTT_printf(0, ...)` 会冲突吗？**  
不会。EDT 使用的是上行通道 `1`、`2` 和下行通道 `1`，保留了通道 `0`；但**不要在 `edt_rtt_t::init()` 之后再次调用 `SEGGER_RTT_Init()`**，否则会清空已注册的 EDT 通道。
