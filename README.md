# RhythmChartEditor 开发文档

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)

用制谱器的桌面 CLI 读写 Arcaea 和 In Falsus 谱面、重载 VFX、调参和导出预览帧。支持 MCP 的客户端也可以调用这些功能，以及使用随包 SDK 编译 VFX。

第一次用 Agent 时，先安装带 **复制 MCP 配置** 菜单的桌面包，再按接入指南完成一次示例读谱。 [安装、客户端配置和连接排查](docs/connect-agent.md)

## 先跑一条 CLI

在本仓库根目录执行下面的命令。示例使用 Linux DEB 安装后提供的 `arcaea-fanmade-editor`。Windows 和 macOS 请使用各自的桌面程序路径。 [各平台入口](docs/cli.md#选择可执行文件)

```sh
arcaea-fanmade-editor chart slice \
  --game arcaea --chart "$PWD/examples/arcaea/2.aff" \
  --start-ms 0 --end-ms 2000
```

结果是一个 JSON 对象。`result.notes` 包含三颗 Tap 和一颗从 2000 ms 开始的 Hold，因为切片包含结束边界。`result.timing_events` 给出节拍信息，`result.revision` 可用于后续补丁的版本检查。

## CLI 命令

| 命令 | 用途 |
| --- | --- |
| `chart slice` | 读取指定毫秒区间的音符、节拍和音频峰值。 |
| `chart patch` | 插入、替换或删除事件，以整批补丁提交。 |
| `vfx context` | 查询目标谱面、曲目目录、工作区和已发现的插件。 |
| `vfx reload` | 校验并重载曲包 VFX，或安装 Arcaea 全局插件。 |
| `vfx seek` | 把正在运行的制谱器定位到指定毫秒。 |
| `vfx capture` | 以 JSON 返回 1 至 4 张 PNG 帧及时间信息。 |
| `vfx diag` | 查询插件和渲染诊断。 |
| `vfx param` | 修改清单中声明的参数，可附带一张预览帧。 |

用 `--chart` 指定磁盘谱面，用 `--pid` 指定正在运行的制谱器进程。`chart patch` 在磁盘模式下直接保存谱面，在 Live 会话中把补丁加入窗口的撤销历史，随后可在窗口中保存。 [完整参数、响应格式和脚本示例](docs/cli.md)

## MCP 接入

`vfx_get_context` 可确认当前正在操作的谱面和会话模式。`vfx_build` 接受 AssemblyScript 源码或预编译的 WASM，生成可用 `vfx reload` 加载的 VFX 包。 [MCP 工具参数和调用示例](docs/mcp.md)

## 谱面和 VFX 示例

- Arcaea 示例包含 `2.aff`、音频、AssemblyScript 和两份 GLSL 着色器。效果按节拍提亮背景。 [Arcaea 示例](examples/arcaea/)
- In Falsus 示例包含 `pulse.spc`、音频和 AssemblyScript。效果在画面边缘绘制随节拍变化的色条。 [In Falsus 示例](examples/infalsus/)
- 修改事件时，先查阅两个游戏的切片字段、ID 格式和原生语句。 [谱面切片与补丁](skill/references/chart-syntax.md)
- 开发特效时，可查阅曲包目录、场景生命周期和抓帧方法。 [VFX 开发参考](skill/references/vfx-recipes.md)
- 给支持 Skill 的客户端提供制谱器工具的使用流程和参考路径。 [Agent Skill](skill/SKILL.md)

## 许可证

本仓库采用 [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)（`LicenseRef-MITNC-1.0`）。
