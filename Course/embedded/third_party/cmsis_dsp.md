# CMSIS-DSP 库

**ARM Cortex-M 官方高性能数字信号处理与数学库**

CMSIS-DSP 是 ARM 为 Cortex-M（及 Cortex-A/R）处理器提供的开源数学与信号处理库，针对硬件单精度浮点单元（FPU）和 DSP/SIMD 扩展指令进行了深度优化，且全程**零堆内存分配**，非常适合在 RoboMaster 机器人 1 kHz 以上的控制循环与姿态解算中使用。

---

## 一、核心功能模块

| 模块 | 典型接口 | 在机器人电控中的常见用途 |
| --- | --- | --- |
| **FastMath** | `arm_sin_f32`、`arm_cos_f32`、`arm_sqrt_f32` | 查表+插值加速三角函数与开方，用于运动学解算、FOC 坐标变换 |
| **Matrix** | `arm_mat_init_f32`、`arm_mat_mult_f32`、`arm_mat_inverse_f32`、`arm_mat_trans_f32` | 卡尔曼滤波（KF/EKF/ESKF）、LQR/MPC 状态空间计算、轮腿动力学求解 |
| **Quaternion** | `arm_quaternion_product_single_f32`、`arm_quaternion_normalize_f32` | IMU 姿态四元数更新与归一化（如 VQF/ESKF 姿态解算） |
| **Filtering** | `arm_biquad_cascade_df1_f32`、`arm_fir_f32` | 陀螺仪/加速度计低通滤波、陷波滤波 |
| **Transform** | `arm_rfft_fast_f32`、`arm_cfft_f32` | 振动频谱分析、离线或在线特征频率提取 |
| **Statistics** | `arm_mean_f32`、`arm_std_f32`、`arm_rms_f32` | 传感器标定、零漂统计与信号幅值评估 |

> 除经典 C 接口（`arm_math.h`）外，CMSIS-DSP 还提供现代 C++ 表达式模板封装 **`dsppp`**（位于 `CMSIS-DSP/dsppp/Include`），支持更直观的向量与矩阵算术写法。

---

## 二、在 PYRo 工程中的集成方式

在 `PYRo-Robot` 工程中，CMSIS-DSP 存放于 `third_party/CMSIS-DSP`，并在根目录 `CMakeLists.txt` 中直接源码编译引入：

```cmake
set(DSP_REPO "${CMAKE_CURRENT_SOURCE_DIR}/third_party/CMSIS-DSP")

add_compile_definitions(
    ARM_MATH_CM7        # STM32H723 为 Cortex-M7 内核；Cortex-M4 对应 ARM_MATH_CM4
    ARM_MATH_LOOPUNROLL # 开启循环展开以提升运算吞吐
)

set(CMSISDSP_BUILD_EXAMPLES OFF CACHE BOOL "Disable examples" FORCE)
set(FASTBUILD ON CACHE BOOL "Build CMSIS-DSP using aggregate sources" FORCE)
set(DISABLEFLOAT16 ON CACHE BOOL "Disable CMSIS-DSP float16 kernels" FORCE)
add_subdirectory(${DSP_REPO} build_cmsis_dsp)

# 即使在 Debug 模式下也为 DSP 内核保留 -O2 与 -ffast-math，防止控制循环超时
target_compile_options(CMSISDSP PRIVATE -O2 -ffast-math)

# 导出 C++ 模板库 dsppp 接口
add_library(dsppp_lib INTERFACE)
target_include_directories(dsppp_lib INTERFACE
    ${DSP_REPO}/dsppp/Include
    ${DSP_REPO}/Include
)
```

链接时只需将 `CMSISDSP` 与 `dsppp_lib` 链接到目标可执行文件或 `PYRo` 库即可直接 `#include "arm_math.h"`。

---

## 三、快速使用示例

### 1. 头文件引入（防 `PI` 宏污染）

`arm_math.h` 内部会定义全局宏 `PI`，在 C++ 工程中容易与自定义常量冲突。PYRo 推荐按如下方式隔离引入（参考 `PYRo/Algorithm/Matrix/pyro_algo_matrix.h`）：

```cpp
#pragma push_macro("PI")
#include "arm_math.h"
#pragma pop_macro("PI")
```

### 2. 常用运算示例

```cpp
#include "arm_math.h"

// 1) 快速三角函数与开方
float rad = 0.5236f; // 30 deg
float s = arm_sin_f32(rad);
float c = arm_cos_f32(rad);
float root = 0.0f;
arm_sqrt_f32(2.0f, &root);

// 2) 四元数归一化（PYRo VQF/ESKF 中直接使用）
float q_in[4]  = {1.0f, 0.01f, -0.02f, 0.0f};
float q_out[4] = {};
arm_quaternion_normalize_f32(q_in, q_out, 1);

// 3) 2x2 矩阵乘法：C = A * B
float a_buf[4] = {1.0f, 2.0f, 3.0f, 4.0f};
float b_buf[4] = {2.0f, 0.0f, 1.0f, 2.0f};
float c_buf[4] = {};

arm_matrix_instance_f32 mat_a, mat_b, mat_c;
arm_mat_init_f32(&mat_a, 2, 2, a_buf);
arm_mat_init_f32(&mat_b, 2, 2, b_buf);
arm_mat_init_f32(&mat_c, 2, 2, c_buf);

arm_status status = arm_mat_mult_f32(&mat_a, &mat_b, &mat_c);
if (status != ARM_MATH_SUCCESS) {
    // 维度不匹配或运算异常处理
}
```

> 在 PYRo 框架中，常规矩阵运算推荐优先使用已封装好编译期维度检查的 `pyro::matrix_t`（`PYRo/Algorithm/Matrix`），其底层已自动调用 CMSIS-DSP。

---

## 四、使用注意事项

1. **避免隐式 `double` 提升**：Cortex-M4/M7 上单精度 `float` 硬件运算远快于双精度，浮点字面量务必带 `f` 后缀（如 `0.5f`、`3.1415926f`），并配合编译选项 `-Wdouble-promotion` 排查。
2. **检查 `arm_status` 返回值**：尤其是 `arm_mat_inverse_f32`（矩阵求逆）在遇到奇异矩阵时会返回 `ARM_MATH_SINGULAR`，且部分 CMSIS-DSP 求逆实现会修改源矩阵缓冲区，传入前需做好拷贝与返回值检查。
3. **输入/输出缓冲区不可混叠（Aliasing）**：矩阵乘法、转置、求逆的输出矩阵 `pDst` 不能与输入矩阵 `pSrc` 指向同一块内存。
4. **注意栈空间**：FreeRTOS 任务栈通常仅几百到几千字节，较大维度矩阵或滤波器状态数组建议使用静态存储或成员变量而非大体积局部数组。
