# 把制谱器接入 Agent

接入后，Agent 可以通过 `rhythm-editor-vfx` 读取制谱器正在编辑的谱面。第一次先用仓库里的 AFF 示例做一次只读调用，确认工具能看到正确的文件，再处理自己的曲目。

## 安装桌面版和 Node.js

本仓库提供开发文档、示例和 Skill。使用与你的系统匹配的制谱器桌面包，启动后在 **文件** 菜单确认有 **复制 MCP 配置**。接着把 `examples/arcaea/` 整个目录下载或从仓库 ZIP 解压出来，保留 `2.aff` 和同目录的 `base.ogg`。

| 系统 | 打开制谱器 | MCP 脚本位置 |
| --- | --- | --- |
| Windows x64 | 解压 Windows ZIP 的完整目录，运行 `ArcaeaFanmadeEditor.exe`。 | EXE 同目录下的 `agent-vfx/mcp/server.mjs` |
| macOS Apple 芯片 | 解压 macOS ZIP，打开 `ArcaeaFanmadeEditor.app`。 | 应用包内的 `Contents/Resources/editor/agent-vfx/mcp/server.mjs` |
| Linux x86_64 / ARM64 | 安装架构对应的 DEB，点击应用菜单里的制谱器图标或运行 `arcaea-fanmade-editor`。 | `/opt/arcaea-fanmade-editor/agent-vfx/mcp/server.mjs` |

桌面包附带 `agent-vfx/mcp/server.mjs` 和它需要的 Node 包。另行安装 **Node.js 18.18 或更新版本**，再从本机终端运行 `node --version`。安装后重新打开 Agent 客户端，让它读到更新后的 PATH。MCP 进程需要与桌面制谱器在同一台电脑、同一系统用户下运行。选择能在这台电脑上以 **stdio** 启动命令的客户端。仅提供远程 URL 输入框的客户端界面无法直接使用这份启动配置。 [Node.js 下载](https://nodejs.org/)

使用 In Falsus 时，桌面 GUI 和原生预览由 Windows x64、macOS Apple 芯片和 Linux x86_64 版提供。Android 和 iOS 版没有 CLI 和 MCP 入口。脚本直接调用 CLI 的方法见专页。 [CLI 各平台入口](cli.md#选择可执行文件)

## 从制谱器复制配置

1. 启动桌面制谱器，用 **文件 → 打开谱面** 打开 `examples/arcaea/2.aff`。让这个窗口保持打开。
2. 用 **文件 → 复制 MCP 配置** 获取本机的 JSON。`args[0]` 是安装目录里 MCP 脚本的完整路径。`env.ARCAEA_EDITOR_CONTROL_SESSIONS` 指向制谱器用于发现 Live 会话的目录。
3. 按下文将同一条服务器配置加入你的客户端。更新安装路径或移动解压目录后，从菜单重新复制。

以下是剪贴板内容的结构。手工配置时，请用自己复制出来的路径替换示例值。若已有其他服务器，把 `rhythm-editor-vfx` 条目合并到原对象里，保留其他条目。Windows 在 JSON 中可使用 `C:/...`，也可用 `\\` 表示路径中的单个反斜杠。

```json
{
  "mcpServers": {
    "rhythm-editor-vfx": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/agent-vfx/mcp/server.mjs"],
      "env": {
        "ARCAEA_EDITOR_CONTROL_SESSIONS": "/absolute/path/to/control-sessions"
      }
    }
  }
}
```

## 配置一个 Agent 客户端

### Cursor

把复制的条目加到用户目录下的 `.cursor/mcp.json`，或项目根目录下的 `.cursor/mcp.json`。前者在所有项目可用，后者仅用于当前项目。在 Cursor 的 MCP 设置中确认 `rhythm-editor-vfx` 已启用并显示工具。 [Cursor MCP 文档](https://cursor.com/docs/context/mcp)

### Codex

在本机终端运行下面这条命令。把两个绝对路径换成剪贴板里的 `env.ARCAEA_EDITOR_CONTROL_SESSIONS` 和 `args[0]`，保留路径外的引号。配置里的其他环境变量可分别通过 `--env "键=值"` 传入。

```sh
codex mcp add rhythm-editor-vfx --env "ARCAEA_EDITOR_CONTROL_SESSIONS=/absolute/path/to/control-sessions" -- node "/absolute/path/to/agent-vfx/mcp/server.mjs"
codex mcp list
```

已有配置也可以在 `~/.codex/config.toml` 中编辑。下面是同一服务器的 TOML 形式，二选一即可。项目级 `.codex/config.toml` 由 Codex 在受信任的项目中读取。

```toml
[mcp_servers.rhythm-editor-vfx]
command = "node"
args = ["/absolute/path/to/agent-vfx/mcp/server.mjs"]

[mcp_servers.rhythm-editor-vfx.env]
ARCAEA_EDITOR_CONTROL_SESSIONS = "/absolute/path/to/control-sessions"
```

重新打开 Codex 会话，在终端界面用 `/mcp` 查看可用工具。使用本机桌面或 IDE 客户端时，确认会话在制谱器所在电脑执行。若编译或渲染用时超过客户端工具时限，可在同一服务器表中设置 `tool_timeout_sec`。 [Codex MCP 文档](https://developers.openai.com/codex/mcp)

### Claude Code

把剪贴板中的路径填进下面的命令。`--scope user` 将该项保存为本机用户配置。

```sh
claude mcp add --transport stdio --scope user --env "ARCAEA_EDITOR_CONTROL_SESSIONS=/absolute/path/to/control-sessions" rhythm-editor-vfx -- node "/absolute/path/to/agent-vfx/mcp/server.mjs"
claude mcp list
```

如果要把配置放在当前项目，可将 JSON 条目加到项目根目录的 `.mcp.json`。打开 Claude Code 后用 `/mcp` 查看连接。 [Claude Code MCP 文档](https://code.claude.com/docs/en/mcp)

### Claude Desktop

在 **Settings → Developer → Edit Config** 打开 `claude_desktop_config.json`，把复制的 `rhythm-editor-vfx` 条目加到 `mcpServers`。保存后完全退出并重新打开客户端，从工具列表确认是否载入。 [本地 MCP 配置文档](https://modelcontextprotocol.io/docs/develop/connect-local-servers)

### VS Code

从命令面板运行 `MCP: Open User Configuration`，或编辑项目的 `.vscode/mcp.json`。将 `rhythm-editor-vfx` 条目放在顶层 `servers` 对象下，保留条目里的 `type`、`command`、`args` 和 `env`。通过 `MCP: List Servers` 选择该服务并启动，再在 Agent 的工具列表中启用它。使用远程工作区时，把这项服务配置在制谱器所在的本机环境。 [VS Code MCP 配置文档](https://code.visualstudio.com/docs/copilot/reference/mcp-configuration)

## 第一次调用

保持 `2.aff` 在制谱器里打开，在 Agent 对话中发送这条指令。

> 请调用 rhythm-editor-vfx 的 vfx_get_context，game 为 arcaea，告诉我 chart_path 和 mode。然后调用 chart_read_slice 读取 0 到 2000 毫秒。有 pid 就用于第二次调用。请列出音符时间和类型，全程只读。

正确连接到窗口时，`mode` 是 `live`，`chart_path` 是你打开的 `2.aff`，切片返回 500、1000、1500 ms 的三颗 Tap 和 2000 ms 开始的 Hold。返回 `headless` 表示 MCP 正通过 CLI 读取磁盘文件。切换到 `pulse.spc` 时，用 `game: "infalsus"` 读取。 [会话选择与工具参数](mcp.md)

工具可用之后，可以让 Agent 阅读仓库里的 `skill/SKILL.md`。保留仓库的目录结构，文中链接才能找到命令参考和示例。 [Agent Skill](../skill/SKILL.md)

## 从终端定位连接问题

终端可以直接送出和客户端相同的 MCP 请求。将下面五行保存为 `mcp-probe.ndjson`。每行是独立的 JSON-RPC 消息。

```jsonl
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"manual-check","version":"1.0"}}}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"vfx_get_context","arguments":{"game":"arcaea"}}}
{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"chart_read_slice","arguments":{"game":"arcaea","start_ms":0,"end_ms":2000}}}
```

在制谱器已打开示例谱面的情况下，用刚复制的路径启动。客户端配置若指定了 Node 的绝对路径，终端也可使用同一个可执行文件。

Linux 或 macOS 终端

```sh
ARCAEA_EDITOR_CONTROL_SESSIONS="/absolute/path/to/control-sessions" \
  node "/absolute/path/to/agent-vfx/mcp/server.mjs" < mcp-probe.ndjson
```

Windows PowerShell

```powershell
$env:ARCAEA_EDITOR_CONTROL_SESSIONS = 'C:/absolute/path/to/control-sessions'
Get-Content .\mcp-probe.ndjson | & node 'C:/absolute/path/to/agent-vfx/mcp/server.mjs'
```

响应 `id: 1` 给出服务名，`id: 2` 的 `result.tools` 中应有八个工具。`id: 3` 与 `id: 4` 在 `result.structuredContent` 中分别返回上下文和切片。若某个工具返回 `isError: true`，从首个文本块读取 `code` 和 `message`。

## 常见问题

| 现象或错误 | 确认办法 |
| --- | --- |
| 菜单里没有 **复制 MCP 配置** | 确认你打开的是带 CLI 与 MCP 的桌面版制谱器。 |
| 菜单提示缺少 MCP 服务 | 检查包内的 `agent-vfx/mcp/server.mjs` 是否在原位置，ZIP 版需完整解压。 |
| 客户端找不到 `node`、`spawn ENOENT` | 用 `node -p "process.execPath"` 取得完整路径，填入配置的 `command`。彻底退出客户端再打开。 |
| `ERR_MODULE_NOT_FOUND` 或启动即退出 | 核对 `args[0]` 指向安装包里的脚本，并保留同目录的 `node_modules`。终端探测能显示 Node 的原始错误。 |
| 工具未出现在 Agent 里 | 核对客户端所用的配置文件、顶层键和本机执行环境。先用终端验证 `tools/list`，再查看客户端 MCP 日志。 |
| 制谱器已打开但 `mode` 返回 `headless` | 确认复制的 `ARCAEA_EDITOR_CONTROL_SESSIONS` 已加入当前客户端配置，服务启动后由与制谱器相同的系统用户运行。 |
| `NO_CHART_LOADED` / `GAME_INACTIVE` | 在制谱器打开本地谱面并切换到对应游戏。可在无头模式通过 `ARCAEA_EDITOR_CHART` 指定文件。 |
| `SESSION_UNREACHABLE` / `SESSION_PERMISSIONS` | 确认客户端和制谱器以同一系统用户运行。重启制谱器并重新复制配置。若在调用中写了 `pid`，用当前 `vfx_get_context` 的返回值。 |
| `CLI_FAILED` / `RESOURCES_UNAVAILABLE` | 检查桌面包和资源是否完整。Linux 调用 `arcaea-fanmade-editor` 或包内 `start-editor.sh`。自定义安装可用 `ARCAEA_EDITOR_EXECUTABLE` 指向实际程序入口。 |
| `EDITOR_BUSY` | 待预览、导入、试玩或其他操作结束后，再针对同一谱面重试。 |
| 能读谱，重载或抓帧报错 | 查看 `vfx_read_diagnostics` 返回的 `stage` 和 `message`。同时核对游戏、难度和 Player 或 OpenGL 环境。 [VFX 重载验收](mcp.md#确认特效已加载) |

如果只需要无头调用，可以关闭制谱器，把绝对谱面路径填入服务器配置的 `env.ARCAEA_EDITOR_CHART`，重启客户端并重新调用 `vfx_get_context`。磁盘谱面及会话选择的规则见参考页。 [环境变量](mcp.md#路径和环境变量)
