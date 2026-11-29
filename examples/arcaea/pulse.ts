import {
  ABI_VERSION, allocate, Blend, CommandWriter, createTarget, Frame, FrameFlag,
  Layer, Opcode, readParam, Scene, ScenePhase, shaderFiles, slot, TargetFlag,
} from "arcaea/assemblyscript/assembly/index";

const writer = new CommandWriter();
const strengthKey = String.UTF8.encode("strength");
let strengthBuffer: u32;
let strength: f32 = 0.12;
let shader: i32;
let target: i32;
let pulseSlot: i32;

/** Return the ABI supported by the example. */
export function mod_abi_version(): u32 { return ABI_VERSION; }

/** Allocate host-writable storage at the requested alignment. */
export function mod_alloc(bytes: u32, align: u32): u32 { return allocate(bytes, align); }

/** Allocate a reusable buffer for the strength parameter. */
export function mod_init(_config: u32): i32 {
  strengthBuffer = allocate(4, 4);
  return strengthBuffer ? 0 : -1;
}

/** Load the scene's parameter value and create its rendering resources. */
export function mod_on_scene(scene: u32, phase: u32): i32 {
  if (scene != Scene.Gameplay || phase != ScenePhase.Enter) return 0;
  const status = readParam(changetype<u32>(strengthKey), <u32>strengthKey.byteLength, strengthBuffer);
  strength = status == 0 ? load<f32>(strengthBuffer) : 0.12;
  shader = shaderFiles("shaders/pulse.vert", "shaders/pulse.frag");
  if (shader <= 0) return -1;
  pulseSlot = slot(shader, "u_pulse");
  target = createTarget(65536, TargetFlag.Linear);
  return pulseSlot > 0 && target > 0 ? 0 : -1;
}

/** This effect derives its state directly from chart time after every seek. */
export function mod_seek(_timeMs: i32): void {}

/** Write a pass that reads from one target and replaces another in the background layer. */
function writePass(record: usize, program: i32, source: i32, output: i32): void {
  store<i32>(record, program);
  store<i32>(record + 4, source);
  store<i32>(record + 8, output);
  store<u32>(record + 16, Layer.Background);
  store<u32>(record + 24, Blend.Replace);
}

/** Use the 500 ms beat interval of this chart to light the background briefly. */
export function mod_update(frame: u32, output: u32): void {
  writer.begin();
  const time = Frame.chartTime(frame);
  if (Frame.scene(frame) == Scene.Gameplay && shader > 0 && target > 0 && time >= 0 &&
      !(Frame.flags(frame) & FrameFlag.ReducedMotion)) {
    const phase = <f32>(time % 500);
    const amount = strength * max<f32>(0, 1 - phase / 160);
    if (amount > 0) {
      writer.uniform(shader, pulseSlot, amount);
      const graph = writer.command(Opcode.RenderGraph, 68);
      store<u32>(graph, 2);
      writePass(graph + 4, shader, 0, target);
      writePass(graph + 36, 0, target, 0);
    }
  }
  writer.finish(output);
}
