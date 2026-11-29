# Arcaea VFX ABI

Arcaea 曲包把 `vfx/` 放在 AFF 所在的曲目目录。`manifest.json` 声明 `abi: 1`、`scope` 和插件 `id`，默认模块名为 `main.wasm`。曲包用 `scope: "chart"`。菜单中安装的全局插件用 `scope: "global"`。

## WASM 与宿主

AssemblyScript 使用 `arcaea/assemblyscript/assembly/index`，C 等语言使用 SDK 的 ABI 声明。模块导出私有 WASM 内存，宿主函数从 `arcaea` 命名空间导入。

| 入口 | 宿主调用时机与模块职责 |
| --- | --- |
| `mod_abi_version()` | 载入时返回 ABI 版本 `1`。 |
| `mod_alloc(bytes, align)` | 申请宿主可写的来宾内存，返回指定对齐的非零偏移。 |
| `mod_init(config)` | 初始化模块并分配可复用状态。 |
| `mod_on_scene(scene, phase)` | 处理场景进入和退出。示例在进入 Gameplay 时建立着色器、参数槽和渲染目标。 |
| `mod_seek(chart_time_ms)` | 跳转时根据 AFF 时间重建模块状态。 |
| `mod_update(frame, out)` | 读入帧数据，写出命令区的地址和长度。AssemblyScript 可用 `CommandWriter`。 |

## 曲包入口与绘制

- `entry` 指定通用 WASM。`difficultyEntries` 可以给 AFF 的 `0` 至 `4` 槽分别设置入口。用 MCP 构建时可用 `difficulty` 更新其中一项，再以相应难度打开谱面。
- 把 GLSL 作为包内素材声明。在模块中通过 `MOD_SHADER_ASSET_PATHS` 或 AssemblyScript 的 `shaderFiles` 按包内路径加载。着色器路径要与构建时的 `assets[].path` 对应。
- 后处理可从 `u_srcTex` 采样输入。有深度纹理能力时，可在对应 Pass 使用 `u_depthTex`。创建资源和设置参数的结构体与命令编号以 SDK 头文件为准。
- 在 `mod_init` 或场景进入阶段读取参数。亮度示例在进入 Gameplay 时用 `readParam` 读取并缓存 `strength`，每帧用缓存值计算背景颜色。 [示例源码](../../examples/arcaea/pulse.ts) · [编译与预览](../../docs/mcp.md#用示例编译和预览-vfx)

和已安装的制谱器对接 ABI 时，可在安装包的 `agent-vfx/skill/references/arcaea-vfx-abi.md` 查阅随版本同步的定义。 [SDK 文档](https://github.com/HoneyKill/arcaea-vfx-sdk#readme) · [ABI 头文件](https://github.com/HoneyKill/arcaea-vfx-sdk/blob/main/c/arcaea_mod_abi.h) · [AssemblyScript 接口](https://github.com/HoneyKill/arcaea-vfx-sdk/blob/main/assemblyscript/assembly/index.ts)
