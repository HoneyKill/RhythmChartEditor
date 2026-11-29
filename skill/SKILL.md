---
name: rhythm-editor-vfx
description: 用 Arcaea 或 In Falsus 制谱器的 CLI 与 MCP 读写谱面、编译和重载曲包 VFX、调参、抓帧和诊断预览。用于处理 AFF、SPC 和 In Falsus .chart 文件。
---

# 制谱器 CLI 与 MCP

如果客户端尚未列出工具，先完成 MCP 配置，并用示例谱面做只读连通检查。 [Agent 接入指南](../docs/connect-agent.md)

## 确定操作目标

1. 使用 MCP 时，先调用 `vfx_get_context`，传入 `game`。使用 CLI 时，先运行 `vfx context --game <game> --chart <path>` 读取磁盘上下文，或用 `--pid` 查询指定窗口。
2. 核对返回的 `chart_path`、`mode`、`song_dir` 和 `workspace_roots`。Live 会话可能有未保存的改动。对指定窗口连续调用 MCP 时，传入它的 `pid`。无头工作流可以用 `ARCAEA_EDITOR_CHART` 选择 MCP 将打开的磁盘谱面。
3. `editor_busy` 为真时等当前操作结束。遇到 `GAME_INACTIVE` 或 `NO_CHART_LOADED` 时先核对窗口中的游戏和谱面。 [会话选择](../docs/cli.md#选定谱面或窗口) · [MCP 配置](../docs/mcp.md)

## 读取和修改谱面

- 用 `chart slice` 或 `chart_read_slice` 读取用户关心的毫秒闭区间。用 `timing_events` 解释拍点和变速，从 `notes` 取事件 ID，从 `audio` 读峰值摘要。
- 用 `chart patch` 或 `chart_apply_patch` 提交 `insert`、`replace` 或 `delete`。保留所读版本的 `revision`，给整批修改写一个能在撤销历史里理解的 `label`。Arcaea ID 为字符串，In Falsus ID 为整数。用切片返回的原生语句作为替换的起点。
- 在报告里注明改的是窗口里的文档还是磁盘文件。Live 编辑可在窗口撤销并保存。无头补丁会写入磁盘。遇到 `REVISION_CONFLICT`，重新读取并核对目标事件后再提交。 [切片字段与补丁示例](references/chart-syntax.md)

## 编译和检查 VFX

1. 从所属游戏的示例复制完整的 WASM 生命周期。Arcaea 的 AssemblyScript 入口导入 `arcaea/assemblyscript/assembly/index`，In Falsus 导入 `infalsus/assemblyscript/assembly/abi`。
2. 对曲包使用 `scope: "chart"`。用 `vfx_build` 编译 `.ts` 或打包已有的 `.wasm`。源码和素材放在 `song_dir` 或已配置的工作区内。将构建结果的 `vfx_dir` 用于判断产物位置。
3. 使用 `vfx_install_reload` 或 `vfx reload` 加载包。Arcaea 全局安装使用 `scope: "global"` 和构建返回的包路径。用 `vfx_read_diagnostics` 或 `vfx diag` 获取插件 ID 对应的错误阶段和消息。
4. 在目标拍点前后抓帧。粒子、拖尾和使用历史纹理的 Pass 可设置 `warmup_frames` 以重建帧历史。调参时使用清单已声明的参数，从实际图片和诊断判断效果是否符合需求。
5. 交付时给出改动的文件、构建和加载结果、已预览的时间点。若没有得到图像或渲染报错，保留原始错误信息。 [构建与抓帧参数](../docs/mcp.md#用示例编译和预览-vfx) · [VFX 开发参考](references/vfx-recipes.md)
