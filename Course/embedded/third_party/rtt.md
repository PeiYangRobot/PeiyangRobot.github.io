# SEGGER RTT 库

**基于 SWD/JTAG 内存环形缓冲区的零外设高速双向实时传输库**

SEGGER RTT（Real-Time Transfer）是一种专为 ARM Cortex-M 等支持后台内存访问的微控制器设计的调试通信机制。与传统串口不同，RTT **不占用 UART/USB 硬件外设**，仅依赖板载 RAM 中的环形缓冲区和一根常规的 SWD/JTAG 调试线，即可实现微秒级写入开销、数百 KB/s 级的双向实时通信。

---

## 一、核心原理与优势

1. **控制块与环形缓冲区**：固件在 RAM 中维护一个名为 `_SEGGER_RTT` 的控制块，控制块内登记若干条**上行通道（Target → Host）**和**下行通道（Host → Target）**，每条通道对应一块环形内存（`RdOff` 读指针、`WrOff` 写指针）。
2. **后台无干扰搬运**：MCU 写入数据时仅做内存拷贝并更新 `WrOff`；上位机（OpenOCD / probe-rs / J-Link）通过 SWD 调试访问端口（DAP）在 CPU 全速运行态下后台读取缓冲区并更新 `RdOff`，**不触发中断、不暂停 CPU**。

| 对比维度 | 传统 UART 串口 | SEGGER RTT |
| --- | --- | --- |
| 硬件资源占用 | 占用 1 路 UART 引脚与外设 / 需额外接串口模块 | **零外设占用**，直接复用烧录调试的 SWD 线 |
| MCU 侧写入耗时 | 受波特率限制（阻塞发送耗时高，DMA 需额外管理） | 仅内存拷贝，通常在**微秒级**完成 |
| 适用场景 | 脱离调试器的外接通信、蓝牙/无线透传 | 在线调试日志、高频示波器波形流（如 1 kHz 多通道） |
| 双向控制 | 需额外处理接收中断/空闲中断 | 原生支持独立 Down Buffer 下行通道 |

---

## 二、写入模式选择

配置上行通道时，需根据实时性要求选择缓冲区满时的行为：

| 宏定义 | 缓冲区满时的行为 | 适用场景 |
| --- | --- | --- |
| `SEGGER_RTT_MODE_NO_BLOCK_SKIP` | 空间不足时**整包跳过不写入**，绝不阻塞 CPU | **PYRo 推荐**——保证强实时控制任务与二进制协议帧完整不撕裂 |
| `SEGGER_RTT_MODE_NO_BLOCK_TRIM` | 仅写入剩余空间能装下的部分，截断尾部 | 普通纯文本日志（不适合带帧头/CRC 的二进制协议） |
| `SEGGER_RTT_MODE_BLOCK_IF_FIFO_FULL` | 死等上位机读走数据 | 仅限离线上机调试，**严禁在控制任务或未接调试器时使用** |

---

## 三、在 PYRo 工程中的配置与引入

在 `PYRo-Robot` 中，SEGGER RTT 位于 `third_party/SEGGER_RTT`，编译为静态库 `SEGGER_RTT`，核心配置在 `SEGGER_RTT_Conf.h`：

```c
/* EDT 定制配置：上行通道 0(Terminal) + 1(EDT_SCOPE) + 2(EDT_LOG)，下行通道 0(Terminal) + 1(EDT_CTRL) */
#define SEGGER_RTT_MAX_NUM_UP_BUFFERS     (3)
#define SEGGER_RTT_MAX_NUM_DOWN_BUFFERS   (2)
#define BUFFER_SIZE_UP                    (1024)
#define BUFFER_SIZE_DOWN                  (256)

/* 与 FreeRTOSConfig.h 中 configLIBRARY_MAX_SYSCALL_INTERRUPT_PRIORITY (5 << 4) 对齐 */
#define SEGGER_RTT_MAX_INTERRUPT_PRIORITY (0x50)
```

PYRo 中各 RTT 通道分工如下：

| 方向 | 通道号 | 名称 | 默认缓冲大小 | 用途 |
| --- | :---: | --- | :---: | --- |
| Up | `0` | `Terminal` | 1024 B | 保留给常规 `SEGGER_RTT_printf` 文本输出 |
| Up | `1` | `EDT_SCOPE` | 8192 B | EDT 示波器 4 样本批量二进制波形流 |
| Up | `2` | `EDT_LOG` | 512 B | EDT 实时结构化日志流 |
| Down | `1` | `EDT_CTRL` | 256 B | 上位机下发动态通道选择、采样率与保活心跳 |

---

## 四、常用 API 示例

```c
#include "SEGGER_RTT.h"

// 1. 初始化 RTT 控制块（整个工程生命周期仅应调用一次）
SEGGER_RTT_Init();

// 2. 配置自定义上行通道（示例：非阻塞整帧跳过模式）
static uint8_t my_up_buf[1024];
SEGGER_RTT_ConfigUpBuffer(1, "MY_CH", my_up_buf, sizeof(my_up_buf),
                          SEGGER_RTT_MODE_NO_BLOCK_SKIP);

// 3. 写入二进制数据或打印日志
SEGGER_RTT_Write(1, frame_buf, frame_len);
SEGGER_RTT_printf(0, "tick = %lu\r\n", HAL_GetTick());

// 4. 从下行通道读取主机发来的控制字节
uint8_t rx[64];
unsigned n = SEGGER_RTT_Read(1, rx, sizeof(rx));
```

---

## 五、使用注意事项

1. **`SEGGER_RTT_Init()` 只能调用一次**：重复调用会重置并清空已注册的自定义通道配置。在启用 PYRo EDT 模块时，由 `edt_rtt_t::init()` 统一完成初始化，用户代码直接向通道 0 输出或调用 `edt_log_send()` 即可。
2. **遵循单通道单写者原则**：若多个 FreeRTOS 任务同时向同一二进制协议通道写入，可能导致帧交错；应由单一任务负责发送，或加互斥锁保护。
3. **中断屏蔽优先级对齐**：`SEGGER_RTT_MAX_INTERRUPT_PRIORITY` 必须与 `FreeRTOSConfig.h` 中的 `configLIBRARY_MAX_SYSCALL_INTERRUPT_PRIORITY` 保持一致，避免 RTT 内部关中断影响更高优先级的硬件中断。
4. **搭配上位机使用**：配合自研 CLion 插件可免配置自动搜索 `_SEGGER_RTT` 并解析波形与日志，详见：
   - [CLion 嵌入式调试插件安装与使用](/Course/embedded/dev_tools/clion_plugin)
   - [PYRo DEBUG — EDT 示波模块](/PYRo-uCtrl-Unity/Debug/EDT)
