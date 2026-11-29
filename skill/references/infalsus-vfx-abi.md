# In Falsus VFX ABI

In Falsus 曲包从 `vfx/manifest.json` 加载 `main.wasm` 和声明资源。确认 `vfx context` 的 `song_dir` 后再放置产物。无头重载和抓帧通过桌面包中的 In Falsus Player 执行。

## WASM 与宿主

AssemblyScript 使用 `infalsus/assemblyscript/assembly/abi`。WASM 导出私有 32 位内存，从 `infalsus` 命名空间导入宿主函数。模块最大 4 MiB，线性内存最大 32 MiB。完成编译后，用 SDK 更新包和签名，MCP 的 `vfx_build` 可以同时完成两步。

| 入口 | 宿主调用时机与模块职责 |
| --- | --- |
| `mod_abi_version()` | 载入时返回 ABI 版本 `1`。 |
| `mod_alloc(bytes)` | 提供非零且至少 8 字节对齐的偏移，容纳相邻的帧输入区和命令区。使用 SDK 的 AssemblyScript 构建时可以复用示例的预留缓冲。 |
| `mod_init()` | 初始化本次载入实例。 |
| `mod_on_scene(scene, phase)` | 处理进入和退出预览场景。 |
| `mod_seek(chart_time_ms, reason)` | 在定位、重开或重载时重建事件和渲染状态。 |
| `mod_update(frame, output, capacity)` | 写入命令，返回已经写入的字节数。用 SDK 的 `appendCommand` 构造正确对齐的记录。 |

## 预览与包资源

- 预览示例通过 `FrameOffset.ChartTime` 读取时间，写入一个 `UiQuadBatch` 命令。可从该入口扩展绘制逻辑。 [示例源码](../../examples/infalsus/pulse.ts)
- 纯 WASM 可使用内置后处理，包括 `POST_TINT`、`POST_BLOOM_BLUR`、`POST_HISTORY` 和 `POST_SCANLINE`。自定义 HLSL 需要按目标平台构建 AssetBundle，并按 SDK 文档声明资源。
- 每个插件的逐帧更新、宿主调用和命令处理合计使用 16 ms 的期限。预览卡顿时，可从粒子数量、批次数或全屏 Pass 排查。
- 构建返回 `signature_verified: true` 后，再调用重载检查 Player 的实际加载结果。若更换 WASM，重新生成清单中的签名。 [构建示例](../../docs/mcp.md#用示例编译和预览-vfx)

随桌面包同步的定义位于 `agent-vfx/skill/references/infalsus-vfx-abi.md`。 [SDK 文档](https://github.com/HoneyKill/infalsus-vfx-sdk#readme) · [ABI 头文件](https://github.com/HoneyKill/infalsus-vfx-sdk/blob/main/include/infalsus_mod_abi.h) · [AssemblyScript 接口](https://github.com/HoneyKill/infalsus-vfx-sdk/blob/main/assemblyscript/assembly/abi.ts)
