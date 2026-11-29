# VFX 开发参考

曲包效果以 WASM 模块随谱面分发。宿主在进入场景、跳转和逐帧更新时调用模块。开发时使用 `vfx context` 的 `song_dir` 确定构建位置。编译后，这个目录的 `vfx/` 包含 `manifest.json`、WASM 和声明的素材。 [构建、重载和抓帧参数](../../docs/mcp.md#用示例编译和预览-vfx)

## 从节拍得到效果相位

先用 `chart slice` 或 `chart_read_slice` 读取效果附近的 Timing、音符和峰值。以固定 120 BPM 为例，每拍 500 ms，在拍点后 160 ms 内做一个逐渐衰减的脉冲，`510 ms` 与 `800 ms` 的截图分别落在脉冲内外。仓库的两个示例都使用这段时间关系。 [Arcaea 源码](../../examples/arcaea/pulse.ts) · [In Falsus 源码](../../examples/infalsus/pulse.ts)

移植到变速谱时，以当前节拍段的起点和 BPM 计算相位，也可使用引擎提供的拍点。纯节拍函数可直接从当前谱面时间得到状态。带状态的粒子、拖尾或事件计数器应在 `mod_seek` 根据目标时间重新建立状态，再按帧推进。这样从时间轴中途预览或热重载时也能回到正确的节奏位置。 [谱面时间与切片](chart-syntax.md)

## 参数与音频输入

在清单的 `params` 声明参数名、类型、默认值和范围。`vfx param` 或 `vfx_set_params` 修改制谱器里的预览值。打包时的默认值由清单和 SDK 产物决定。

- **Arcaea** 从 `Frame` 读取宿主提供的音频频谱和 RMS。在 `mod_init` 或场景进入回调中用 `host_read_param` 读取清单参数，再把缓存的数值用于逐帧更新。 [Arcaea ABI](arcaea-vfx-abi.md)
- **In Falsus** 用 SDK 的 `fft(frame, index)` 读取频谱。MCP 构建含参数的包时生成 `editor-params.bin`。按参数名的 UTF-16 字典序排列，每项是一个小端 `float32`。布尔值为 `0` 或 `1`，选项为从 `0` 开始的索引。模块可用 `host_read_asset` 将该资源读入复用缓冲区，检查返回长度后按 `4 * index` 读取。Player 预览会从同一接口提供实时值。 [In Falsus ABI](infalsus-vfx-abi.md)

波形切片的峰值适合定位段落和音频瞬态。运行时可以用频谱控制效果的亮度、运动或扩散。对连续频段取平均，再做时间平滑，可减少单个采样尖峰造成的闪烁。

## 检查重载与画面

1. 编译后加载同一曲目的 VFX。如果是 Arcaea，核对当前 AFF 难度是否落在清单的 `entry` 或 `difficultyEntries` 上。
2. 用 `vfx diag` 查看着色器、WASM 初始化或 Player 的原始消息。记录失败的插件 ID 和阶段，再决定修改源码还是调整包内路径。
3. 先在 720p 下抓效果开始、最强和结束时的画面。若使用拖尾、历史纹理或状态模拟，可用 30 帧预热复现之前约半秒的更新。定稿时可用 1080p 检查着色器和 UI 边缘。
4. 对比默认参数和想交付的设置。让 Tap、Hold、Arc、Trace、Sky Area 和判定线在强拍帧上保持可辨认。 [CLI 帧导出](../../docs/cli.md#vfx-capture)

Arcaea 可随曲包带 GLSL 源文件。In Falsus 的 WASM 可以调用内置后处理，使用自定义 HLSL 时需要为目标平台构建 Unity AssetBundle。 [Arcaea 着色器接口](arcaea-vfx-abi.md) · [In Falsus 渲染接口](infalsus-vfx-abi.md)
