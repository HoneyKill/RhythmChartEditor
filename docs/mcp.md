# 制谱器 MCP

MCP 把当前谱面、曲包 VFX 和预览渲染提供给本机客户端。桌面包内的 `agent-vfx/mcp/server.mjs` 是 stdio 服务入口。运行它需要 Node.js 18.18 或更新版本，桌面包已附带需要的 Node 依赖。 [Node.js 下载](https://nodejs.org/)

## 配置客户端

先在桌面版复制配置，并用 `vfx_get_context` 和 `chart_read_slice` 验证当前谱面。接入指南包含各客户端的配置格式和可以从终端执行的 MCP 探测。 [把制谱器接入 Agent](connect-agent.md)

## 工具参数和对应 CLI

所有工具都要求 `game`，值为 `arcaea` 或 `infalsus`。传入可选的正整数 `pid` 可以锁定一扇 GUI 窗口。下表中的参数为工具调用的 `arguments` 字段。

| MCP 工具 | 必填参数 | 可选参数 | 对应入口 |
| --- | --- | --- | --- |
| `vfx_get_context` | `game` | `pid` | `vfx context` |
| `chart_read_slice` | `game`、`start_ms`、`end_ms` | `pid` | `chart slice` |
| `chart_apply_patch` | `game`、`patch_ops`、`label` | `pid`、`revision` | `chart patch` |
| `vfx_build` | `game`、`entry` | `pid`、`lang`、`scope`、`plugin_id`、`difficulty`、`manifest`、`assets` | MCP 构建器，也可使用独立 SDK 构建工具。 |
| `vfx_install_reload` | `game` | `pid`、`scope`、`vfx_dir` | `vfx reload` |
| `vfx_capture_frames` | `game`、`times_ms` | `pid`、`resolution`、`warmup_frames`、`grid` | `vfx capture` |
| `vfx_read_diagnostics` | `game` | `pid`、`plugin_id` | `vfx diag` |
| `vfx_set_params` | `game`、`plugin_id`、`params` | `pid`、`preview_ms`、`resolution` | `vfx param` |

`chart_read_slice` 用毫秒闭区间，返回的 `revision` 可原样传给 `chart_apply_patch`。从切片结果取事件 ID，使用 `insert`、`replace` 或 `delete` 构造 `patch_ops`，每次 1 至 256 条。补丁的 `label` 用于 GUI 撤销历史。谱面修改的保存行为取决于会话模式。 [事件字段和补丁示例](../skill/references/chart-syntax.md)

`vfx_install_reload` 的默认 `scope` 为 `chart`，对应当前 `song_dir/vfx`。Arcaea 支持 `scope: "global"`，此时用 `vfx_dir` 指定授权目录中的包目录或压缩包。全局重载会安装插件。可从 `plugin_ids` 和 `diagnostics` 查看重载结果。

`vfx_capture_frames` 接受 1 至 4 个非负毫秒值。`resolution` 默认为 `720p`，也可选 `1080p`。`warmup_frames` 可填 0 至 120。`grid` 支持 `1x1`、`1x2`、`2x1`、`2x2`。显式指定时，格子要能容纳全部帧。服务返回帧元数据及带时间和拍点标注的 PNG，客户端可从图片内容块读取。CLI 返回的是每帧独立的 Base64 PNG。 [CLI 抓帧和解码](cli.md#vfx-capture)

`vfx_set_params` 的 `params` 是清单参数名到 JSON 值的映射。支持数值、布尔值和枚举选项，范围由清单决定。`preview_ms` 可让同一次调用返回该时刻的 PNG。调参后可再用 `vfx_get_context` 读取有效值。

## 路径和环境变量

MCP 会优先连接当前用户最新启动且游戏匹配的 Live 会话。调用前先读取 `vfx_get_context` 的 `mode`、`pid`、`chart_path` 和 `song_dir`。Live 修改可看到未保存的改动，保存由 GUI 执行。没有可连接的 GUI 时，MCP 通过 CLI 对磁盘谱面执行，补丁成功后会保存文件。有窗口但游戏未激活或还没有打开谱面时，先在窗口切换游戏或打开目标谱面。

| 变量 | 设置位置和用途 |
| --- | --- |
| `ARCAEA_EDITOR_CONTROL_SESSIONS` | MCP 客户端配置中的 `env`。用于定位本机 Live 会话，菜单复制的配置已填好。 |
| `ARCAEA_EDITOR_CHART` | MCP 客户端配置中的 `env`。无头模式下传给 CLI 的本地谱面路径，省略时使用制谱器记住的该游戏谱面。 |
| `ARCAEA_EDITOR_EXECUTABLE` | MCP 客户端配置中的 `env`。开发或非标准安装时显式指定桌面程序或 Linux 启动脚本。 |
| `ARCAEA_EDITOR_VFX_WORKSPACE` | 制谱器和 MCP 的进程环境。允许访问当前曲目以外的 VFX 源码、素材和包。值为已存在的绝对目录，Linux 和 macOS 用 `:` 分隔，Windows 用 `;` 分隔。 |
| `ARCAEA_VFX_SDK` / `INFALSUS_VFX_SDK` | MCP 客户端配置中的 `env`。使用本地 SDK 时覆盖随包 SDK 路径。 |

`vfx_get_context` 的 `workspace_roots` 显示实际可用的根目录。`vfx_build.entry` 的相对路径从 `song_dir` 解析，素材对象的 `source` 相对于入口文件目录。包内的 `path` 使用正斜杠。源码、素材和传给 `vfx_install_reload` 的包都必须位于授权目录内。

## 用示例编译和预览 VFX

把 `examples/arcaea/` 或 `examples/infalsus/` 复制到可写目录，打开副本中的 `2.aff` 或 `pulse.spc`。用 `vfx_get_context` 确认 `song_dir` 指向副本。以下 JSON 填入对应工具的 `arguments`。

**Arcaea** 的 `vfx_build` 调用包含两份着色器和一个亮度参数。两个资产对象各用 `source` 指向源码文件，用 `path` 指定在生成包中的路径。

```json
{
  "game": "arcaea",
  "entry": "pulse.ts",
  "scope": "chart",
  "plugin_id": "demo.beat-pulse",
  "assets": [
    {"source": "shaders/pulse.vert", "path": "shaders/pulse.vert"},
    {"source": "shaders/pulse.frag", "path": "shaders/pulse.frag"}
  ],
  "manifest": {
    "params": {
      "strength": {"type": "float", "default": 0.12, "min": 0, "max": 0.25, "step": 0.01}
    }
  }
}
```

**In Falsus** 的 `vfx_build` 调用编译边缘色条示例。这个效果的绘制逻辑都在 `pulse.ts` 中。

```json
{
  "game": "infalsus",
  "entry": "pulse.ts",
  "scope": "chart",
  "plugin_id": "demo.beat-pulse"
}
```

`vfx_build` 返回 `vfx_dir`、`wasm`、`manifest` 和 `compiler`。曲包产物默认在 `song_dir/vfx`，包含 WASM、`manifest.json` 和声明的素材。In Falsus 使用本地开发密钥签名，并在成功时返回 `signature_verified: true`。编译成功后以相同的 `game` 调用 `vfx_install_reload`，传入 `{"game":"arcaea","scope":"chart"}` 或 `{"game":"infalsus","scope":"chart"}`。保持同一个 Live PID，并检查返回的 `plugin_ids` 包含 `demo.beat-pulse`。

两个示例都是 120 BPM，拍间隔为 500 ms。下面比较 500 ms 节拍刚触发的画面和 300 ms 后的画面。In Falsus 示例把 `game` 改为 `infalsus`。

```json
{
  "game": "arcaea",
  "times_ms": [510, 800],
  "resolution": "720p",
  "grid": "2x1"
}
```

Arcaea 示例可调用 `vfx_set_params`，传入 `{"game":"arcaea","plugin_id":"demo.beat-pulse","params":{"strength":0.2},"preview_ms":510}`，对比更强的亮度。遇到加载或着色器错误时调用 `vfx_read_diagnostics`。构建和重载完成后，也可切换到 [CLI 的调试命令](cli.md#调试-vfx)。

### 确认特效已加载

`vfx_build` 的 `manifest_valid` 和 `signature_verified` 描述构建后的包。先确认 `vfx_install_reload` 成功返回目标插件 ID，再在目标拍点抓帧检查效果。图像返回成功只能确认这一帧完成渲染，需结合重载结果和画面判断目标效果是否生效。

重载失败时，保留 `vfx_install_reload` 的 `details.diagnostics`，也可以调用 `vfx_read_diagnostics`。常见问题可以从诊断阶段定位。

| 诊断 | 排查 |
| --- | --- |
| Arcaea 的 `VFX framebuffer allocation` | 查看诊断中的 OpenGL 错误、帧缓冲状态和画布尺寸。Linux 无显示模式需要可用的桌面 OpenGL 和 EGL 驱动。 |
| Arcaea 报当前难度未加载 | 检查 `vfx context` 的 `difficulty`、清单的 `entry` 或 `difficultyEntries` 和随返回附带的渲染诊断。 |
| In Falsus 的 `PREVIEW_NOT_READY` | 确认当前平台有随包 In Falsus Player，并等待 Player 打开谱面。 |
| In Falsus 的 `Invalid chartImporter file or extension counts.` | 检查清单声明的 `chartImporter`。转换器至少需要一个文件名或扩展名，最多 256 个文件名和 32 个扩展名。普通曲包 VFX 可省略该字段。 |

### `vfx_build` 输入细节

- `lang` 默认为 `assemblyscript`，`entry` 指向 `.ts`。`wasm`、`c`、`rust` 和 `zig` 均接收已有的 `.wasm`。用对应 SDK 编译出 WASM 后，再交给 MCP 校验和打包。
- `manifest` 会覆盖现有清单中的同名顶层字段。`plugin_id` 优先于清单 `id`。`manifest.params` 声明的是整个参数对象，重建时带上需要保留的参数。
- `assets` 可传 `{"source":"...","path":"..."}` 复制文件，也可传包内相对路径字符串，声明已经存在于 `vfx/` 中的文件。
- `difficulty` 为 `0` 至 `4` 的 Arcaea AFF 难度槽位。指定后更新清单的 `difficultyEntries`。省略时构建通用入口。
- `scope: "global"` 适用于 Arcaea。构建结果位于曲目中的 `.agent-vfx/global/<id>/vfx` 或原有工作目录。使用返回的 `vfx_dir` 执行安装。

## 从程序发起工具调用

MCP 客户端以 stdio 启动 Node 进程，每行读写一个 JSON-RPC 对象。客户端完成 `initialize` 后通过 `tools/list` 获取完整参数 schema，通过 `tools/call` 调用工具。下面的请求读取当前 Arcaea 谱面的 0 至 2000 ms。

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"chart_read_slice","arguments":{"game":"arcaea","start_ms":0,"end_ms":2000}}}
```

成功的工具结果在 `result.structuredContent`，同时有一份 `result.content[]` 的 JSON 文本。抓帧和带预览的调参会附加 `mimeType: "image/png"` 的 `image` 内容块。`result.isError: true` 表示工具失败，可从第一个文本块解析 `code`、`message` 和 `details`。协议解析失败则在外层返回 `error`。
