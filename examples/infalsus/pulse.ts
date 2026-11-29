import {
  ABI_VERSION, COMMAND_CAPACITY, COMMAND_HEADER, Command, FRAME_BYTES, FrameOffset,
  RecordBytes, appendCommand,
} from "infalsus/assemblyscript/assembly/abi";

/** Return the ABI supported by the example. */
export function mod_abi_version(): i32 { return ABI_VERSION; }

/** Return the aligned scratch region reserved by the SDK compiler. */
export function mod_alloc(bytes: u32): usize {
  return bytes <= FRAME_BYTES + COMMAND_CAPACITY ? 8 : 0;
}

/** Initialize the stateless effect. */
export function mod_init(): i32 { return 0; }

/** Accept gameplay and preview scene notifications. */
export function mod_on_scene(_scene: u32, _phase: u32): i32 { return 0; }

/** Accept transport changes. The next frame supplies the new chart time. */
export function mod_seek(_timeMs: f64, _reason: u32): i32 { return 0; }

/** Draw a small beat indicator that leaves the field unobstructed. */
export function mod_update(frame: usize, output: usize, capacity: u32): i32 {
  const time = load<f64>(frame, FrameOffset.ChartTime);
  if (time < 0) return 0;
  const pulse = max<f32>(0, 1 - <f32>(time % 500) / 160);
  const quad = appendCommand(output, capacity, 0, Command.UiQuadBatch, 0, RecordBytes.UiQuad);
  if (!quad) return 0;
  store<u32>(quad, 0);
  store<f32>(quad, 0.05, 4);
  store<f32>(quad, 0.94, 8);
  store<f32>(quad, 0.04 + 0.12 * pulse, 12);
  store<f32>(quad, 0.012, 16);
  store<u8>(quad, 92, 20);
  store<u8>(quad, 236, 21);
  store<u8>(quad, 211, 22);
  store<u8>(quad, <u8>(120 + 100 * pulse), 23);
  return <i32>(COMMAND_HEADER + RecordBytes.UiQuad);
}
