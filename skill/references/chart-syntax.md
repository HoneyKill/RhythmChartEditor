# 谱面切片与补丁

`chart slice` 和 `chart_read_slice` 读取一个毫秒区间。需要修改时，用返回的事件 ID 和 `revision` 构造 `chart patch` 或 `chart_apply_patch` 请求。 [CLI 命令](../../docs/cli.md) · [MCP 工具](../../docs/mcp.md)

## 切片结果

切片包含两端。持续音符只要与区间相交就会返回，起止时间保持原样。例如查询 0 至 2000 ms 时，起始时间恰好为 2000 ms 的 Hold 也会出现在结果中。

| 字段 | 含义 |
| --- | --- |
| `start_ms`、`end_ms` | 请求的区间，单位为毫秒。 |
| `notes` | 区间内的音符或与区间相交的持续音符。 |
| `timing_events` | 拍点和谱面控制事件。Arcaea 为每个分组提供区间内的 Timing，并在存在时附带区间开始前的上一条 Timing。In Falsus 始终返回 `chart(...)` 头行，并提供区间相交的 BPM、轨道等事件。 |
| `start_tempo` | In Falsus 在起点生效的 BPM、每小节拍数和当前节拍段的时间原点。 |
| `revision` | 本次读取对应的文档版本。提交补丁时可传回这个数值。 |
| `audio` | 区间内的波形峰值摘要。 |

`audio.status` 可为 `ready`、`pending`、`absent` 或 `error`。`ready` 时，`peaks` 从 `start_ms` 开始，每隔 `peak_stride_ms` 一个点。原始采样桶宽为 `interval_ms`，通常是 5 ms。较长区间会将连续多个桶合成一项并取最大值，最多返回 128 项。`max_peak` 是全区间最大峰值，`rms_peak` 是原始峰值的均方根。

Arcaea 用 AFF 谱面毫秒，取音频波形时加上 `AudioOffset`，报告在 `audio.source_offset_ms`。In Falsus 用歌曲毫秒时钟。定位一个短促的音频瞬态时，可缩小切片区间以得到更细的峰值步长。

### Arcaea 事件

切片中的 `id` 和 `parent_id` 是字符串。`group` 是 TimingGroup 编号，根组为 `0`。音符有 `kind`、`start_ms`、`end_ms` 和 `aff`，地键还带有 `lane` 和 `lane_position`。`aff` 给出可用于补丁的原生语句。

```text
timing(0,120.00,4.00);
(500,1);
hold(2000,2500,4);
arc(2600,3000,0.20,0.80,s,0.50,0.75,0,none,true)[arctap(2800)];
```

`hold` 的第二个数是结束毫秒数。Arc 和 Trace 共用 `arc(...)`，由末尾布尔值区分。随父 Arc 存在的 ArcTap 在切片中会给出 `parent_id`。移动已有的子音符可对其 ID 用 `arctap(2800);`，新增附属 ArcTap 可替换父 Arc 语句，并在方括号里加入新时间。Timing 结果提供 `id`、`time_ms`、`bpm`、`beats_per_line`、`group` 和 `locked`。TimingGroup 至少保留一个 Timing 节点，锁定分组会拒绝补丁。

### In Falsus 事件

`.spc` 和 `.chart` 使用整数 `id`、`kind`、`time`、`end` 和原生 `text`，地面音符还有 `lane` 和 `width`。`chart(...)` 定义初始 BPM 和拍数。下面两种地面音符的轨道和宽度参数顺序不同。

```text
chart(120,4)
tap(500,1,2)
hold(2000,1,4,500)
bpm(3000,140,4)
track(3400,0.8)
```

- `tap(time, width, lane)` 从第 2 轨开始，占 1 轨。
- `hold(time, lane, width, duration)` 从第 1 轨开始，占 4 轨，持续 500 ms。
- 轨道编号为 0 至 5。边轨 0 和 5 的最大宽度为 1。中间轨道的宽度需留在中间轨区域内。
- Flick、Sky Area、轨道开关及保留拍相位的 BPM 事件可从切片的 `text` 取现有语句再修改，以保留原有的坐标、枚举和参数顺序。

## 补丁操作

`patch_ops` 是按顺序提交的数组，每次 1 至 256 条。每条插入或替换使用一行原生语句。

| `op` | 字段 | 说明 |
| --- | --- | --- |
| `insert` | `text`，Arcaea 可加 `group` | 插入新事件，ID 由制谱器分配。Arcaea 默认写入根组。 |
| `replace` | `id`、`text` | 用同类型语句替换现有事件。Arcaea 可加 `group` 来确认事件所属分组。 |
| `delete` | `id` | 删除指定事件。In Falsus 的基础 `chart(...)` 头行只支持替换。 |

下面的 `patch_ops` 可用于 `chart patch --patch` 的 JSON 输入。示例把一颗新 Tap 插入根 TimingGroup。

```json
[
  {"op": "insert", "group": 0, "text": "(750,2);"}
]
```

在 `examples/infalsus/pulse.spc` 的副本里，读取包含 500 ms 的切片之后，可把 `tap(500,1,1)` 改成 `tap(500,1,2)`。以该次读取返回的整数 ID 替换下例中的 `2`，并将版本通过 `--revision` 或 `revision` 随请求传入。 `2` 是随仓库示例当前的 ID。

```json
[
  {"op": "replace", "id": 2, "text": "tap(500,1,2)"}
]
```

整批按原生语法、位置、分组和事件类型校验，通过后作为一次编辑提交。部分同值替换可能返回 `warnings`。Live 与无头模式各自读取自己的版本，修改前从同一目标重新读取切片。若返回 `REVISION_CONFLICT`，先检查最新事件再重建补丁。 [磁盘和 Live 模式的写入行为](../../docs/cli.md#修改谱面)
