# 制谱器 CLI

制谱器的桌面程序接收 `chart` 和 `vfx` 两组子命令。每次调用执行一项操作，向 stdout 写一行 UTF-8 JSON。这一页的命令可以从本仓库根目录运行，使用 `examples/` 内的谱面作为输入。

## 选择可执行文件

| 桌面包 | 从终端调用 |
| --- | --- |
| Linux DEB | `arcaea-fanmade-editor` |
| Linux 已解包目录 | 目录中的 `start-editor.sh` |
| macOS Apple 芯片 | 应用包中的 `Contents/MacOS/ArcaeaFanmadeEditor` |
| Windows x64 | 解压目录中的 `ArcaeaFanmadeEditor.exe` |

命令行功能以桌面程序的 `vfx --help` 输出为准。下文用 `chart_editor` 表示上表中的命令或完整路径，用 `jq` 提取 JSON 字段。

```sh
chart_editor=arcaea-fanmade-editor
aff_chart="$PWD/examples/arcaea/2.aff"
spc_chart="$PWD/examples/infalsus/pulse.spc"

"$chart_editor" vfx --help | jq -r '.result.usage'
```

macOS 可将 `chart_editor` 设为 `/Applications/ArcaeaFanmadeEditor.app/Contents/MacOS/ArcaeaFanmadeEditor`，按实际应用位置调整。Windows PowerShell 可直接调用 EXE 并解析响应。

```powershell
$chartEditor = 'C:\Tools\ArcaeaEditor\ArcaeaFanmadeEditor.exe'
$affChart = (Resolve-Path .\examples\arcaea\2.aff).Path
& $chartEditor vfx context --game arcaea --chart $affChart | ConvertFrom-Json
```

## 选定谱面或窗口

调用时把命令组放在第一个参数位置，例如 `chart slice`。

| 参数或变量 | 行为 |
| --- | --- |
| `--game arcaea` / `--game infalsus` | Arcaea 对应 `.aff`。In Falsus 对应 `.spc` 和 `.chart`。省略游戏时，程序根据给定文件的后缀识别游戏。连 Live 会话时建议明确填写。 |
| `--chart <路径>` | 在无头模式中打开本地文件。未提供时，先读 `ARCAEA_EDITOR_CHART`，再查找编辑器为该游戏记住的最近谱面文件。脚本可显式传路径以固定目标。 |
| `--pid <正整数>` | 操作该进程在 GUI 中已打开的工作区，可以看到未保存的编辑。PID 可从系统进程列表或 MCP 的 `vfx_get_context` 获取。 |
| `--request <JSON对象>` | 传入 JSON 参数。`--request -` 从 stdin 读取，最多 1 MiB。对应命令行选项覆盖 JSON 中的同名字段。`--chart` 和 `--pid` 通过命令行选项传入。 |

除 `vfx seek` 外，CLI 在未指定 `--pid` 时对磁盘文件执行。`vfx seek` 必须连接运行中的 GUI，省略 PID 时查找游戏匹配的可用会话。

## 读取上下文和谱面

### `vfx context`

```sh
"$chart_editor" vfx context --game arcaea --chart "$aff_chart" |
  jq '.result | {game, mode, chart_path, song_dir, revision, manifest_status}'
```

`mode` 为 `headless` 或 `live`。`chart_path` 是本次操作的谱面，`song_dir` 决定相对于曲目解析的 VFX 路径，`vfx_dir` 是曲包预期使用的 VFX 目录。`workspace_roots` 列出允许访问 VFX 文件的根目录。`manifest_status` 为 `absent`、`present` 或 `invalid`，清单无效时可查看 `manifest_error`。Live 会话还可用 `editor_busy` 和 `dirty` 判断窗口是否忙碌、文档是否有未保存改动。

### `chart slice`

```sh
"$chart_editor" chart slice \
  --game arcaea --chart "$aff_chart" --start-ms 0 --end-ms 2000 |
  jq -r '.result.notes[] | [.id, .start_ms, .end_ms, .aff] | @tsv'

"$chart_editor" chart slice \
  --game infalsus --chart "$spc_chart" --start-ms 0 --end-ms 2000 |
  jq -r '.result.notes[] | [.id, .time, .end, .text] | @tsv'
```

`--start-ms` 和 `--end-ms` 均必填，时间允许在 −86400000 至 86400000 ms 之间。范围是闭区间，与区间相交的持续音符会按原始起止时间返回。每次最多返回 12000 条音符和节拍事件，超出时可缩小区间。两个游戏的事件字段有所不同。 [切片字段与时间基准](../skill/references/chart-syntax.md#切片结果)

脚本也可以把参数作为 JSON 传入。

```sh
"$chart_editor" chart slice --chart "$aff_chart" --request - <<'JSON'
{"game":"arcaea","start_ms":500,"end_ms":1500}
JSON
```

## 修改谱面

### `chart patch`

`--patch` 接受包含 1 至 256 条操作的 JSON 数组，`--patch -` 从 stdin 读取。用 `--label` 给整批编辑命名，最多 160 个字符。插入使用 `text`，替换和删除使用同一份切片刚返回的 `id`。`--revision` 可校验编辑目标仍是读取时的版本。

下面在示例的副本中加一颗 Tap。先读取版本，再提交修改。

```sh
demo_dir=$(mktemp -d)
cp examples/arcaea/2.aff examples/arcaea/base.ogg "$demo_dir/"
demo_chart="$demo_dir/2.aff"

revision=$("$chart_editor" chart slice \
  --game arcaea --chart "$demo_chart" --start-ms 500 --end-ms 1000 |
  jq -er '.result.revision')

"$chart_editor" chart patch --game arcaea --chart "$demo_chart" \
  --revision "$revision" --label '在 750 ms 加一颗 Tap' --patch - <<'JSON'
[
  {"op":"insert","group":0,"text":"(750,2);"}
]
JSON
```

返回 `affected_events`、`affected_notes`、`warnings` 和更新后的 `revision`。无头模式成功写入后可返回 `undo_on_open: true`，重新打开保存后的文件可恢复对应的撤销历史。使用 `--pid` 时，补丁成为 GUI 中的一次可撤销编辑，保存由窗口完成。收到 `REVISION_CONFLICT` 时重新读取目标区间并核对事件，再生成补丁。 [操作字段和原生语法](../skill/references/chart-syntax.md#补丁操作)

## 调试 VFX

### `vfx reload`

```sh
"$chart_editor" vfx reload --game arcaea --chart "$aff_chart" --scope chart
```

`chart` 是默认 scope，加载 `song_dir/vfx/manifest.json` 所在的包。先用 SDK 或 MCP 的 `vfx_build` 构建产物。Arcaea 和 In Falsus 均支持曲包重载，In Falsus 的重载需要桌面包中的 Unity Player。命令返回 `plugin_ids`、`elapsed_ms` 和 `diagnostics`。 [构建示例](mcp.md#用示例编译和预览-vfx)

Arcaea 全局插件使用 `--scope global --vfx-dir <绝对路径>`，输入可为插件目录或压缩包，成功时会安装到制谱器的全局插件库。仅做 Arcaea 包校验时可加 `--request '{"validate_only":true}'`，返回 `valid` 和 `plugin_id`。指定的路径须在当前曲目或 `ARCAEA_EDITOR_VFX_WORKSPACE` 声明的工作区中。 [工作区配置](mcp.md#路径和环境变量)

### `vfx seek`

```sh
"$chart_editor" vfx seek --game arcaea --ms 1500
```

将活动 GUI 的播放头定位到 1500 ms，返回实际的 `time_ms`。多窗口时加 `--pid <进程号>`。

### `vfx capture`

```sh
"$chart_editor" vfx capture --game arcaea --chart "$aff_chart" \
  --times 510,800 --warmup-frames 30 --resolution 720p > frames.json
```

`--times` 接受 1 至 4 个以逗号分隔的非负毫秒值。`--resolution` 支持 `720p` 和 `1080p`，默认 `720p`。`--warmup-frames` 为 0 至 120 的整数，默认 0。开启预热会以固定 60 Hz 步长推进到目标帧，可用于带历史状态的特效。

`result.frames[]` 中每帧包含 `time_ms`、`beat`、`width`、`height`、`elapsed_ms` 和 `png_base64`。下例将第一帧写成普通 PNG，适用于 Linux。macOS 的 `base64` 使用 `-D` 解码。

```sh
jq -er '.result.frames[0].png_base64' frames.json | base64 -d > frame-510.png
```

抓帧会初始化渲染器。Arcaea 需要可用的 OpenGL 环境，Linux 无显示会话的离屏路径使用 EGL。In Falsus 依赖随包 Player，目前原生预览随 Windows x64、macOS Apple 芯片和 Linux x86_64 桌面包提供。单独读写谱面的命令可先用于检查文件和参数。

### `vfx diag`

```sh
"$chart_editor" vfx diag --game arcaea --chart "$aff_chart" --id demo.beat-pulse |
  jq '.result.diagnostics'
```

`--id` 可选，用于按插件 ID 过滤。无头调用会尝试初始化预览，并把预览启动失败加入诊断列表。定位问题时一起看 `stage`、`code` 和原始 `message`。

### `vfx param`

```sh
"$chart_editor" vfx param --game arcaea --chart "$aff_chart" \
  --id demo.beat-pulse --key strength --value 0.2 --preview-ms 510
```

先构建带 `strength` 参数的 Arcaea 示例。`--key` 与 `--value` 成对使用，值按 JSON 解析。也可用 `--params '{"strength":0.2}'` 传入键值对象，一次更新多个参数。`--params -` 从 stdin 读取该对象。参数名和取值范围由插件清单定义。布尔值使用 `true` 或 `false`，选项值可用从 0 开始的索引或带 JSON 引号的选项名。

结果的 `params` 是生效后的参数快照。参数保存在制谱器设置中。修改曲包里的默认值需要更新清单并重新构建。加上 `--preview-ms` 会返回 `result.preview.frames[0]`，可按抓帧示例解码。若只有抓帧阶段失败，可用 `vfx context` 查看已保存的参数。

## 处理响应和错误

正常执行时退出码为 `0`，结果在 `result`。CLI 返回错误时退出码为 `1`，可从 `error.data.code` 读取业务错误码，从 `error.message` 获取原始原因。Qt 和引擎日志写到 stderr，脚本可将 stdout 单独重定向为 JSON。

```json
{"jsonrpc":"2.0","id":1,"error":{"code":-32602,"message":"end_ms 必须大于或等于 start_ms。","data":{"code":"INVALID_PARAMS"}}}
```

| `error.data.code` | 处理方式 |
| --- | --- |
| `NO_CHART_LOADED` | 提供一个存在的谱面路径，或在指定窗口里打开谱面。 |
| `GAME_INACTIVE` | 核对 `--game` 和文件后缀，或在 GUI 切换到对应游戏的工作区。 |
| `LIVE_REQUIRED` | 启动制谱器并打开谱面，再核对 `--pid`。 |
| `EDITOR_BUSY` | 等渲染或导入完成。谱面编辑还要求 GUI 处在编辑模式。 |
| `REVISION_CONFLICT` | 重新读取当前目标与版本，检查变更后重建补丁。 |
| `PATH_NOT_ALLOWED` | 用 `vfx context` 查看 `song_dir` 和 `workspace_roots`，检查路径存在且处于授权目录内。 |
| `GL_UNAVAILABLE` / `PREVIEW_NOT_READY` | 用 `vfx diag` 排查 OpenGL、离屏渲染或 In Falsus Player。 |
