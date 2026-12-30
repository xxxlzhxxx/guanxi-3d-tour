// Longitude wraps once at atan's branch cut. A fragment quad straddling
// that meridian otherwise sees a full panorama as its pixel footprint and
// fetches the coarsest mip. Keep the latitude and the real local footprint.
export const panoramaGLSL=`
#ifndef GUANXI_PANORAMA
#define GUANXI_PANORAMA
vec2 panoramaGradient(vec2 delta) {
    delta.x -= floor(delta.x + 0.5);
    return delta;
}
vec4 panoramaSample(sampler2D tex, vec2 uv) {
    return textureGrad(tex, uv, panoramaGradient(dFdx(uv)), panoramaGradient(dFdy(uv)));
}
// Compute the gradients before choosing a probe, including across corners.
vec4 panoramaSample(sampler2D a, sampler2D b, bool first, vec2 uv) {
    vec2 dx = panoramaGradient(dFdx(uv)), dy = panoramaGradient(dFdy(uv));
    return first ? textureGrad(a, uv, dx, dy) : textureGrad(b, uv, dx, dy);
}
#endif
`
