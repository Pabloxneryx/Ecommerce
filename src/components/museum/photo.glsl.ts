// Lancer de chemins : chaque pixel suit de vrais rayons lumineux dans la salle.
import { BVHShaderGLSL } from "three-mesh-bvh";

export const quadVertex = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;

export const traceFragment = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;
precision highp isampler2D;
precision highp sampler2DArray;
#define INFINITY 1e20
#define BVH_STACK_DEPTH 48
#define PI 3.14159265359
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.bvh_ray_functions}

uniform BVH bvh;
uniform sampler2D attrs;     // 3 texels par sommet : normale + matériau, tangente, uv + uv de lumière
uniform sampler2D records;   // matériaux (ligne 0), salles (ligne 1), lumières (ligne 2)
uniform sampler2DArray surfaceMap, reliefMap, artMap, labelMap, lightMaps;
uniform sampler2D focusMap, skyMap, previous, previousAlbedo, previousNormal;
uniform mat4 invProjection, cameraWorld;
uniform vec2 resolution;
uniform float pixelAngle, focusLayer;
uniform int sampleIndex, roomCount;
in vec2 vUv;
layout( location = 0 ) out vec4 outColor;
layout( location = 1 ) out vec4 outAlbedo;   // matière + distance
layout( location = 2 ) out vec4 outNormal;

uvec4 seed;
vec4 rnd() {
  seed = seed * 1664525u + 1013904223u;
  seed.x += seed.y * seed.w; seed.y += seed.z * seed.x; seed.z += seed.x * seed.y; seed.w += seed.y * seed.z;
  seed ^= seed >> 16u;
  seed.x += seed.y * seed.w; seed.y += seed.z * seed.x; seed.z += seed.x * seed.y; seed.w += seed.y * seed.z;
  return vec4( seed ) / 4294967296.0;
}
/** Suite à faible discrépance : au premier impact, les échantillons se répartissent régulièrement et l'image se lisse bien plus vite. */
vec4 shift, shift2;
vec4 spread4( vec4 offset, vec4 ratio ) { return fract( offset + ratio * float( sampleIndex + 1 ) ); }
const vec4 R1 = vec4( 0.7548776662, 0.5698402910, 0.8191725134, 0.6710436067 );
const vec4 R2 = vec4( 0.5497004779, 0.8566748839, 0.7338918566, 0.6287067210 );
float luma( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
vec4 record( int i, int row ) { return texelFetch( records, ivec2( i, row ), 0 ); }
vec4 attr( uint v, int k ) { int i = int( v ) * 3 + k; return texelFetch( attrs, ivec2( i % 4096, i / 4096 ), 0 ); }
mat3 frameOf( vec3 n ) {
  float s = n.z >= 0.0 ? 1.0 : - 1.0;
  float a = - 1.0 / ( s + n.z ), b = n.x * n.y * a;
  return mat3( vec3( 1.0 + s * n.x * n.x * a, s * b, - s * n.x ), vec3( b, s + n.y * n.y * a, - n.y ), n );
}

struct Hit {
  vec3 p, n, ng, color, light;
  float rough, metal, alpha, kind, baked, height;
};

int roomAt( float z ) {
  for ( int i = 0; i < roomCount; i ++ ) if ( z >= record( i * 3, 1 ).x - 0.25 ) return i;
  return roomCount - 1;
}

bool blocked( vec3 o, vec3 d, float far ) {
  uvec4 f; vec3 n, b; float side, t = INFINITY;
  return bvhIntersectFirstHit( bvh, o, d, f, n, b, side, t ) && t < far;
}

/** Premier objet touché, avec sa matière. lodBias : textures plus floues pour les rebonds. */
bool trace( vec3 o, vec3 d, float spread, float travelled, out Hit h ) {
  uvec4 f = uvec4( 0u ); vec3 ng, b; float side, t = INFINITY;
  if ( ! bvhIntersectFirstHit( bvh, o, d, f, ng, b, side, t ) ) return false;
  h.p = o + d * t;
  h.ng = ng;
  vec4 a0 = attr( f.x, 0 ), a1 = attr( f.y, 0 ), a2 = attr( f.z, 0 );
  vec3 n = normalize( a0.xyz * b.x + a1.xyz * b.y + a2.xyz * b.z );
  if ( dot( n, ng ) < 0.0 ) n = - n;
  vec4 tg = attr( f.x, 1 );
  vec4 uv = attr( f.x, 2 ) * b.x + attr( f.y, 2 ) * b.y + attr( f.z, 2 ) * b.z;
  int m = int( a0.w + 0.5 ) * 4;
  vec4 m0 = record( m, 0 ), m1 = record( m + 1, 0 ), m2 = record( m + 2, 0 ), m3 = record( m + 3, 0 );
  h.color = m0.rgb; h.kind = m0.a; h.rough = m1.x; h.metal = m1.y; h.alpha = 1.0; h.height = h.p.y;
  // tg.w : taille d'une unité de texture en mètres
  float footprint = 0.45 * ( travelled + t ) * spread / max( 0.12, abs( dot( ng, d ) ) ) / max( 1e-5, tg.w );
  if ( m3.w > 0.5 ) h.color *= tg.xyz * b.x + attr( f.y, 1 ).xyz * b.y + attr( f.z, 1 ).xyz * b.z;
  if ( m2.x > - 0.5 ) {
    vec4 c = textureLod( surfaceMap, vec3( uv.xy, m2.x ), log2( max( 1.0, footprint * float( textureSize( surfaceMap, 0 ).x ) ) ) );
    h.color *= c.rgb;
    if ( m1.w > 0.5 ) h.alpha = c.a;
  }
  if ( m2.y > - 0.5 ) {
    vec4 r = textureLod( reliefMap, vec3( uv.xy, m2.y ), log2( max( 1.0, footprint * float( textureSize( reliefMap, 0 ).x ) ) ) );
    h.rough *= r.b; h.metal *= r.a;
    vec2 xy = ( r.rg * 2.0 - 1.0 ) * m1.z;
    vec3 T = tg.xyz - n * dot( tg.xyz, n );
    if ( dot( T, T ) > 1e-6 && m1.z > 0.0 && m3.w < 0.5 ) {
      T = normalize( T );
      // Signe de la bitangente porté par la longueur de la tangente (1 ou 2).
      vec3 B = cross( n, T ) * ( dot( tg.xyz, tg.xyz ) > 2.0 ? - 1.0 : 1.0 );
      n = normalize( T * xy.x + B * xy.y + n * sqrt( max( 0.05, 1.0 - dot( xy, xy ) ) ) );
    }
  }
  if ( m2.z > - 0.5 ) {
    vec4 c;
    if ( m3.z > 0.5 ) c = textureLod( labelMap, vec3( uv.xy, m2.z ), log2( max( 1.0, footprint * float( textureSize( labelMap, 0 ).y ) ) ) );
    else if ( abs( m2.z - focusLayer ) < 0.5 ) c = textureLod( focusMap, uv.xy, log2( max( 1.0, footprint * float( textureSize( focusMap, 0 ).x ) ) ) );
    else c = textureLod( artMap, vec3( uv.xy, m2.z ), log2( max( 1.0, footprint * float( textureSize( artMap, 0 ).x ) ) ) );
    h.color *= c.rgb;
    if ( m1.w > 0.5 ) h.alpha = c.a;
  }
  h.baked = m2.w > - 0.5 ? 1.0 : 0.0;
  h.light = vec3( 0.0 );
  if ( h.baked > 0.5 ) h.light = textureLod( lightMaps, vec3( clamp( uv.zw, vec2( 0.004 ), vec2( 0.996 ) ) * m3.xy, m2.w ), 0.0 ).rgb;
  h.n = dot( n, d ) < 0.0 ? n : normalize( n - d * ( dot( n, d ) + 0.01 ) );
  h.rough = clamp( h.rough, 0.045, 1.0 );
  return true;
}

/** Ce qu'on voit à travers une verrière. */
vec3 skyFrom( vec3 o, vec3 d ) {
  if ( d.y < 0.02 ) return vec3( 0.0 );
  int r = roomAt( o.z );
  vec4 pane = record( r * 3 + 1, 1 );
  if ( pane.a < 0.5 ) return pane.rgb;
  return pane.rgb * textureLod( skyMap, fract( d.xz / ( d.y + 0.35 ) * 0.42 + 0.5 ), 0.0 ).rgb;
}

float ggx( float nh, float a ) { float a2 = a * a, k = nh * nh * ( a2 - 1.0 ) + 1.0; return a2 / ( PI * k * k ); }

/** Lumière directe : une source est tirée au sort selon ce qu'elle apporte réellement ici, puis on vérifie qu'elle est visible. */
vec3 direct( Hit h, vec3 v, vec3 diffuse, vec3 f0, vec4 r ) {
  int room = roomAt( h.p.z );
  vec4 info = record( room * 3 + 2, 1 );
  int first = int( info.x + 0.5 ), count = int( info.y + 0.5 );
  float H = info.z, sum = 0.0, chosen = 0.0, far = 0.0, pick = r.w;
  vec3 best = vec3( 0.0 ), dir = vec3( 0.0 );
  for ( int i = 0; i < count; i ++ ) {
    int k = ( first + i ) * 3;
    vec4 a = record( k, 2 ), b = record( k + 1, 2 ), c = record( k + 2, 2 );
    vec3 l, e; float dist;
    if ( a.w < 0.5 ) {            // ouverture vitrée : x0 z0 x1 z1
      vec3 q = vec3( mix( b.x, b.z, r.x ), H - 0.002, mix( b.y, b.w, r.y ) );
      l = q - h.p; dist = length( l ); l /= dist;
      if ( l.y <= 0.0 ) continue;
      e = a.rgb * l.y * ( b.z - b.x ) * ( b.w - b.y ) / max( 0.02, dist * dist );
    } else if ( a.w < 1.5 ) {     // soleil
      l = normalize( b.xyz + vec3( r.x - 0.5, 0.0, r.y - 0.5 ) * 0.022 );
      dist = ( H + 0.012 - h.p.y ) / l.y;
      if ( dist <= 0.0 ) continue;
      e = a.rgb;
    } else {                      // spot
      vec3 q = b.xyz + ( r.xyz - 0.5 ) * 0.07;
      l = q - h.p; dist = length( l ); l /= dist;
      float cone = clamp( ( - dot( l, c.xyz ) - c.w ) / ( b.w - c.w ), 0.0, 1.0 );
      e = a.rgb * cone * cone * ( 3.0 - 2.0 * cone ) / max( 0.5, dist );
      dist -= 0.2;
    }
    float nl = dot( h.n, l );
    if ( nl <= 0.0 || dot( h.ng, l ) <= 0.0 ) continue;
    vec3 value = diffuse / PI;
    if ( a.w > 0.5 ) {
      vec3 hv = normalize( l + v );
      float al = max( 0.05, h.rough * h.rough ), nv = max( 0.05, dot( h.n, v ) ), kk = al * 0.5;
      value += ( f0 + ( 1.0 - f0 ) * pow( 1.0 - max( 0.0, dot( hv, v ) ), 5.0 ) ) * ggx( max( 0.0, dot( h.n, hv ) ), al ) * 0.25 / ( ( nl * ( 1.0 - kk ) + kk ) * ( nv * ( 1.0 - kk ) + kk ) );
    }
    vec3 contribution = e * nl * value;
    float w = luma( contribution );
    if ( w <= 0.0 ) continue;
    sum += w;
    float p = w / sum;
    if ( pick < p ) { pick /= p; best = contribution; chosen = w; dir = l; far = dist; } else pick = ( pick - p ) / ( 1.0 - p );
  }
  if ( chosen <= 0.0 || blocked( h.p + h.ng * 0.0015, dir, far - 0.002 ) ) return vec3( 0.0 );
  return best * sum / chosen;
}

vec3 halfVector( vec3 v, float a, vec2 u ) { // distribution GGX des normales visibles
  vec3 vh = normalize( vec3( a * v.xy, v.z ) );
  float len = dot( vh.xy, vh.xy );
  vec3 t1 = len > 0.0 ? vec3( - vh.y, vh.x, 0.0 ) / sqrt( len ) : vec3( 1.0, 0.0, 0.0 ), t2 = cross( vh, t1 );
  float r = sqrt( u.x ), phi = 2.0 * PI * u.y, p1 = r * cos( phi ), p2 = r * sin( phi ), s = 0.5 * ( 1.0 + vh.z );
  p2 = ( 1.0 - s ) * sqrt( 1.0 - p1 * p1 ) + s * p2;
  vec3 nh = p1 * t1 + p2 * t2 + sqrt( max( 0.0, 1.0 - p1 * p1 - p2 * p2 ) ) * vh;
  return normalize( vec3( a * nh.xy, max( 0.0, nh.z ) ) );
}

void main() {
  seed = uvec4( uvec2( gl_FragCoord.xy ), uint( sampleIndex ), 7919u );
  rnd();
  shift = rnd(); shift2 = rnd();
  // Même décalage pour toute l'image : les bords sont réguliers dès les premières passes.
  vec4 r = spread4( vec4( 0.5 ), vec4( 0.7548776662, 0.5698402910, 0.0, 0.0 ) );
  // Filtre en tente : bords nets sans crénelage.
  vec2 j = vec2( r.x < 0.5 ? sqrt( 2.0 * r.x ) - 1.0 : 1.0 - sqrt( 2.0 - 2.0 * r.x ), r.y < 0.5 ? sqrt( 2.0 * r.y ) - 1.0 : 1.0 - sqrt( 2.0 - 2.0 * r.y ) ) * 0.75;
  vec2 ndc = ( gl_FragCoord.xy + j ) / resolution * 2.0 - 1.0;
  vec4 far = invProjection * vec4( ndc, 1.0, 1.0 );
  vec3 d = normalize( mat3( cameraWorld ) * ( far.xyz / far.w ) ), o = cameraWorld[ 3 ].xyz;

  vec3 sum = vec3( 0.0 ), through = vec3( 1.0 );
  vec3 before = vec3( 0.0 ), tint = vec3( 1.0 );
  float neutral = - 1.0;
  float art = 0.0, spread = pixelAngle, travelled = 0.0;
  vec4 albedo = vec4( 1.0, 1.0, 1.0, 60.0 );
  vec3 facing = - d;
  bool glossy = true, seen = false;   // le rayon vient de l'œil ou d'un reflet : il voit les verrières
  int bounce = 0;
  for ( int step = 0; step < 8 && bounce < BOUNCES; step ++ ) {
    Hit h;
    if ( ! trace( o, d, spread, travelled, h ) ) {
      if ( glossy ) sum += through * skyFrom( o, d );
      if ( ! seen ) albedo.rgb = max( sum, vec3( 0.02 ) );
      break;
    }
    travelled += distance( o, h.p );
    if ( h.alpha < 0.99 && rnd().x > h.alpha ) { o = h.p + d * 0.0005; continue; }
    // La lumière des verrières est déjà comptée par direct() : un rebond diffus ne la recompte pas.
    if ( ! glossy && h.height > record( roomAt( h.p.z ) * 3 + 2, 1 ).z + 0.001 ) break;
    if ( ! seen ) { seen = true; albedo = vec4( max( h.color * ( bounce == 0 && h.ng.y > 0.9 && h.p.y < 0.01 ? 0.86 : 1.0 ), vec3( 0.02 ) ), travelled ); facing = h.n; }
    if ( h.kind > 0.5 && h.kind < 1.5 ) { sum += through * h.color; break; }
    bool picture = h.kind > 1.5;
    if ( picture && bounce > 0 ) { sum += through * h.color; break; }
    // Dès le premier rebond, on relit la lumière résolue de la salle au lieu de poursuivre au hasard.
    if ( bounce > 0 && h.baked > 0.5 ) { sum += through * h.color * ( 1.0 - 0.7 * h.metal ) * h.light / PI; break; }

    vec3 v = - d;
    if ( bounce == 0 && h.ng.y > 0.9 && h.p.y < 0.01 ) { h.color *= 0.86; h.rough = max( 0.045, h.rough * 0.62 ); } // sol ciré
    float nv = max( 0.0, dot( h.n, v ) );
    if ( picture ) {
      // L'œuvre reste fidèle à sa photographie ; la lumière de la salle ne fait que la modeler.
      art = 1.0;
      sum += h.color * 0.72;
      through *= 0.28;
    }
    vec3 f0 = mix( vec3( 0.04 ), h.color, h.metal );
    vec3 fresnel = f0 + ( max( vec3( 1.0 - h.rough ), f0 ) - f0 ) * pow( 1.0 - nv, 5.0 );
    vec3 diffuse = h.color * ( 1.0 - h.metal );
    sum += through * direct( h, v, diffuse, picture ? vec3( 0.0 ) : f0, bounce == 0 ? spread4( shift, R1 ) : rnd() );

    vec4 u = bounce == 0 ? spread4( shift2, R2 ) : rnd();
    float p = picture ? 0.0 : clamp( luma( fresnel ) / max( 1e-4, luma( fresnel ) + luma( diffuse ) ), 0.12, 1.0 );
    if ( luma( diffuse ) < 1e-3 && ! picture ) p = 1.0;
    mat3 basis = frameOf( h.n );
    if ( u.z < p ) {
      float a = h.rough * h.rough;
      vec3 local = v * basis;
      vec3 hv = basis * halfVector( vec3( local.xy, max( 0.001, local.z ) ), a, u.xy );
      d = reflect( - v, hv );
      float nl = dot( h.n, d );
      if ( nl <= 0.0 || dot( h.ng, d ) <= 0.0 ) break;
      float a2 = a * a;
      vec3 F = f0 + ( 1.0 - f0 ) * pow( 1.0 - max( 0.0, dot( v, hv ) ), 5.0 );
      through *= F * 2.0 * nl / ( nl + sqrt( a2 + ( 1.0 - a2 ) * nl * nl ) ) / p;
      spread += a * 0.5;
      glossy = true;
    } else {
      float s = sqrt( u.x ), phi = 2.0 * PI * u.y;
      d = basis * vec3( s * cos( phi ), s * sin( phi ), sqrt( max( 0.0, 1.0 - u.x ) ) );
      if ( dot( h.ng, d ) <= 0.0 ) break;
      through *= diffuse * ( 1.0 - fresnel ) / ( 1.0 - p );
      spread += 0.25;
      glossy = false;
      if ( neutral < 0.0 ) {
        // Balance des blancs : la lumière renvoyée par le sol et les murs teinte la pièce sans la noyer, un plafond blanc se lit blanc.
        neutral = h.ng.y < - 0.9 ? 0.3 : 0.55;
        before = sum; tint = through;
        sum = vec3( 0.0 ); through = vec3( 1.0 );
      }
    }
    o = h.p + h.ng * 0.0015;
    bounce ++;
  }
  float bright = max( sum.r, max( sum.g, sum.b ) );
  if ( neutral > 0.0 ) sum *= min( 1.0, 2.5 / max( 2.5, bright ) );   // écrête les éclats isolés
  if ( neutral > 0.0 ) sum = before + tint * mix( vec3( dot( sum, vec3( 1.0 / 3.0 ) ) ), sum, neutral );
  if ( any( isnan( sum ) ) || any( isinf( sum ) ) ) sum = vec3( 0.0 );
  float peak = max( sum.r, max( sum.g, sum.b ) );
  sum *= min( 1.0, 5.0 / max( 5.0, peak ) );
  ivec2 at = ivec2( gl_FragCoord.xy );
  float share = 1.0 / float( sampleIndex + 1 );
  outColor = vec4( sum, art ); outAlbedo = albedo; outNormal = vec4( facing, 1.0 );
  if ( sampleIndex > 0 ) {
    outColor = mix( texelFetch( previous, at, 0 ), outColor, share );
    outAlbedo = mix( texelFetch( previousAlbedo, at, 0 ), outAlbedo, share );
    outNormal = mix( texelFetch( previousNormal, at, 0 ), outNormal, share );
  }
}`;

/** Débruitage : lisse la lumière seule, jamais au travers d'une arête, et de moins en moins à mesure que l'image se précise. */
export const cleanFragment = /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D image, albedo, normals;
uniform mat4 invProjection, cameraWorld;
uniform int stride, first;
uniform float noise;
in vec2 vUv;
out vec4 outColor;
float luma( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
vec3 light( ivec2 p ) { vec3 c = texelFetch( image, p, 0 ).rgb; return first == 1 ? c / max( texelFetch( albedo, p, 0 ).rgb, vec3( 0.02 ) ) : c; }
vec3 place( ivec2 p, ivec2 size ) {
  vec4 q = invProjection * vec4( ( vec2( p ) + 0.5 ) / vec2( size ) * 2.0 - 1.0, 1.0, 1.0 );
  return normalize( mat3( cameraWorld ) * ( q.xyz / q.w ) ) * texelFetch( albedo, p, 0 ).a;
}
void main() {
  ivec2 at = ivec2( gl_FragCoord.xy ), size = textureSize( albedo, 0 );
  vec3 c = light( at ), n = normalize( texelFetch( normals, at, 0 ).xyz ), p = place( at, size );
  // Luminosité locale moyennée, pour ne pas suivre le grain lui-même.
  float l = 0.0;
  for ( int y = - 1; y <= 1; y ++ ) for ( int x = - 1; x <= 1; x ++ ) l += luma( light( clamp( at + ivec2( x, y ), ivec2( 0 ), size - 1 ) ) ) / 9.0;
  float reach = 0.004 * length( p ) + 0.002, scale = noise * l + 0.004;
  vec3 sum = c; float total = 1.0;
  const float kernel[ 3 ] = float[ 3 ]( 1.0, 0.667, 0.167 );
  for ( int y = - 2; y <= 2; y ++ ) for ( int x = - 2; x <= 2; x ++ ) {
    if ( x == 0 && y == 0 ) continue;
    ivec2 q = at + ivec2( x, y ) * stride;
    if ( any( lessThan( q, ivec2( 0 ) ) ) || any( greaterThanEqual( q, size ) ) ) continue;
    vec3 s = light( q );
    float w = kernel[ abs( x ) ] * kernel[ abs( y ) ]
      * pow( max( 0.0, dot( n, normalize( texelFetch( normals, q, 0 ).xyz ) ) ), 48.0 )
      * exp( - abs( dot( n, place( q, size ) - p ) ) / reach - abs( luma( s ) - l ) / scale );
    sum += s * w; total += w;
  }
  outColor = vec4( sum / total, 1.0 );
}`;

export const showFragment = /* glsl */ `
precision highp float;
uniform highp sampler2D image, albedo, raw;
uniform float fade;
in vec2 vUv;
out vec4 outColor;
vec3 soften( vec3 color ) {
  const float start = 0.76;
  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak < start ) return color;
  float d = 1.0 - start, next = 1.0 - d * d / ( peak + d - start );
  color *= next / peak;
  return mix( color, vec3( next ), 1.0 - 1.0 / ( 0.15 * ( peak - next ) + 1.0 ) );
}
void main() {
  vec4 c = vec4( texture( image, vUv ).rgb * max( texture( albedo, vUv ).rgb, vec3( 0.02 ) ), texture( raw, vUv ).a );
  vec3 rgb = mix( soften( c.rgb ), min( c.rgb, vec3( 1.0 ) ), c.a );
  rgb = mix( rgb * 12.92, 1.055 * pow( max( rgb, vec3( 0.0 ) ), vec3( 1.0 / 2.4 ) ) - 0.055, step( vec3( 0.0031308 ), rgb ) );
  outColor = vec4( rgb, fade );
}`;
