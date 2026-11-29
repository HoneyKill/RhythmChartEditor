varying vec2 v_uv;
uniform sampler2D u_srcTex;
uniform vec4 u_pulse;

void main() {
    vec4 source = texture2D(u_srcTex, v_uv);
    gl_FragColor = vec4(mix(source.rgb, vec3(0.65, 0.85, 1.0), u_pulse.x), source.a);
}
