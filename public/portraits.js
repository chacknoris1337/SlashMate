// Draw once into the same transparent, 256-unit canvas as the other bosses.
// The silhouettes and large color shapes have to read at both 104 px and 610 px.
function finish(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const light = ctx.createLinearGradient(0, 0, 256, 256);
  light.addColorStop(0, 'rgba(255,255,255,.16)');
  light.addColorStop(0.5, 'rgba(255,255,255,0)');
  light.addColorStop(1, 'rgba(0,0,0,.2)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 256, 256);
  const shade = ctx.createRadialGradient(128, 117.76, 76.8, 128, 128, 199.68);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();
}

function brushes(ctx) {
  function path(d, fill, stroke, width = 1) {
    const shape = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke(shape);
    }
  }
  function line(d, color, width) {
    path(d, null, color, width);
  }
  function oval(x, y, rx, ry, fill, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function gradient(x1, y1, x2, y2, ...colors) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  // Reflect the left side about the portrait axis, keeping catchlights on the lit side.
  function pair(draw) {
    draw(1);
    ctx.save();
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
    draw(-1);
    ctx.restore();
  }
  return { path, line, oval, gradient, pair };
}

function hoodie({ path, line, oval, gradient, pair }, { rim, cloth, fold, lining, cord }) {
  path('M34 215 Q32 167 103 166 H153 Q224 167 222 215 Z', lining);
  path('M3 258 Q5 234 33 217 L86 188 H170 L223 217 Q251 234 253 258 Z', gradient(55, 204, 64, 260, cloth, fold));
  pair(() => {
    path('M3 257 Q9 232 45 212 L59 222 Q22 233 3 257', rim);
    path('M29 256 Q52 236 89 240 Q53 242 44 256', lining);
    path('M28 256 Q42 243 49 242 Q40 247 37 256', cloth);
  });
  // Neck, chin shadow, and the V of the undershirt.
  path(
    'M94 143 H162 L166 182 L184 198 L128 236 L72 198 L90 182 Z',
    gradient(95, 165, 140, 222, '#ce795e', '#ffbc97', '#f0a483'),
  );
  path('M93 158 L164 155 L165 186 Q151 199 132 201 Q113 198 91 185Z', '#a847394f');
  path('M97 203 Q126 223 159 203 L128 237Z', lining);
  pair(() => {
    path(
      'M91 168 Q72 173 91 196 Q104 211 128 225 L128 249 Q85 241 49 224 C22 211 40 175 91 168Z',
      gradient(65, 176, 82, 242, rim, cloth, fold),
    );
    path('M91 169 Q60 184 97 213 Q66 199 69 189 Q55 194 54 201 Q49 180 91 169', fold);
    path('M34 207 Q40 225 121 241 L128 249 Q44 239 34 207', lining);
    line('M41 197 Q48 181 74 176', rim, 3);
    oval(103, 228, 5.7, 4.5, fold, 0.2);
    oval(103, 228, 4.4, 3.4, rim, 0.2);
    line('M103 228 Q99 239 100 258', lining, 6.5);
    line('M103 228 Q99 239 100 258', cord, 4.5);
  });
}

function ears({ path, gradient, pair }, offset) {
  pair(() => {
    const x = 60 + offset;
    path(`M${x + 14} 104 c-15 -13 -21 1 -13 20 q5 17 17 13Z`, gradient(x, 98, x + 2, 136, '#ffc3a3', '#de8972'));
    path(`M${x + 3} 117 q-2 -18 9 -7 l1 20 q-8 -4 -5 -12 q-2 -7 -5 -1`, '#c67362');
  });
}

function eyes({ path, line, oval, pair }, iris) {
  pair((side) => {
    path('M82 103 Q95 86 114 102 Q103 96 82 103Z', '#af57494d');
    path('M84 104 Q96 92 112 104 Q99 113 84 104Z', '#fffaf1');
    oval(99, 103.5, 5.9, 5.5, iris);
    oval(99, 103, 3.4, 3.8, '#272433');
    path('M82 101 Q88 103 91 100 Q101 94 113 104 Q98 97 87 105Z', '#4d302c');
    oval(99 - side * 2.3, 101.7, 1.65, 1.65, '#fff');
    line('M88 110 Q95 114 104 112', '#b05e4b66', 1.35);
  });
}

export function drawGotham(ctx) {
  const b = brushes(ctx);
  const { path, line, oval, gradient, pair } = b;
  hoodie(b, { rim: '#fc6256', cloth: '#da2839', fold: '#a21230', lining: '#670f26', cord: '#381325' });
  // A little embroidered rook.
  path(
    'M181 239 H185 V243 H188 V239 H192 V243 H195 V239 H199 V246 H196 L197 252 H199 V255 H181 V252 H183 L184 246 H181Z',
    '#ffe1b6',
  );
  ears(b, 3);
  path(
    'M128 29 C80 27 66 56 72 106 L76 135 Q78 153 94 165 L113 178 Q128 188 143 178 L162 165 Q178 153 180 135 L184 106 C190 56 176 27 128 29Z',
    gradient(90, 54, 156, 165, '#ffe7c9', '#ffccaa', '#ee997c'),
  );
  path(
    'M77 91 Q80 53 95 51 Q140 62 161 48 L175 86 L178 122 L164 137 Q155 123 135 130 L121 130 Q98 124 91 139 L78 119Z',
    '#ffdfbf7d',
  );
  path('M172 62 Q184 86 180 125 Q174 144 157 146 L166 129 L159 127 Q177 114 172 62Z', '#cb645345');
  // Swept quiff, short sides and a softly lit part.
  path(
    'M74 109 Q64 80 68 57 Q69 41 79 35 C78 11 127 18 146 7 Q164 5 175 26 Q190 34 189 65 L182 109 L177 98 C179 59 164 55 159 46 C144 56 113 44 93 53 Q79 58 79 98Z',
    gradient(92, 13, 171, 91, '#493740', '#32242d', '#231c29'),
    '#745058',
    1.4,
  );
  path('M77 37 Q96 18 134 20 Q159 17 165 22 C136 19 125 38 83 41 Q115 34 123 27 Q96 28 77 37Z', '#6b4850');
  path('M146 8 Q158 7 167 19 Q151 10 117 21Z', '#92645f');
  path('M108 45 Q150 36 156 24 Q160 44 108 45 M168 33 Q187 32 184 68 Q182 46 168 33', '#533845');
  path('M69 76 Q67 49 88 45 L77 57 L82 55 Q75 62 69 76', '#806062');
  line('M80 32 Q84 23 110 19', '#be8270', 1.7);
  // Expressive brows and bright blue eyes behind pale acetate frames.
  path('M79 86 Q89 73 112 79 Q118 81 116 86 L106 85 Q90 81 79 86Z', '#452e2d');
  path('M140 88 Q139 80 158 81 Q171 82 177 90 Q164 85 152 87 L142 89Z', '#452e2d');
  eyes(b, '#3784a3');
  pair(() => oval(89, 124, 12, 6, '#f0715f3d', 0.17));
  path('M129 97 Q129 114 137 120 Q142 124 135 127 Q126 131 118 124 Q126 124 129 120Z', '#d87b62');
  path('M125 102 L128 118 Q131 123 121 123Z', '#ffead4');
  line('M117 125 Q120 123 123 126 M133 126 Q138 123 139 125', '#a55243', 1.6);
  const lens = 'M73 94 Q73 87 88 87 Q107 86 118 91 Q124 94 122 103 Q120 118 108 119 L91 119 Q76 119 73 94Z';
  pair(() => {
    line('M64 99 L75 96', '#c1c9d3', 5);
    line(lens, '#a7594c73', 7);
    path(lens, '#c6eeff30', '#fffdf2', 4.8);
    path('M77 93 Q81 89 91 90 L79 103Z M99 90 H104 L83 112 L81 109Z', '#ffffff78');
    line('M89 119 L107 119 Q117 118 120 110', '#bfdeec', 1.5);
  });
  line('M122 98 Q128 94 134 98', '#fffdf2', 4);
  // A pointed chin beard, moustache and smile with a slightly lifted corner.
  path(
    'M95 148 Q106 166 121 166 L122 158 L134 158 L135 166 Q151 163 159 148 L159 168 Q145 181 128 187 Q111 181 97 169Z',
    gradient(114, 147, 139, 183, '#563739', '#30222d'),
  );
  path('M100 160 Q110 171 129 177 Q114 175 102 168Z', '#88524b');
  path('M103 141 Q127 145 154 139 Q142 158 126 155 Q113 155 103 141Z', '#ae5047');
  path('M106 142 Q126 144 151 141 Q128 159 106 142', '#fffdf2');
  path('M99 143 Q100 130 116 129 L128 132 L138 129 Q153 128 157 142 Q143 135 128 138 Q111 135 99 143Z', '#3a2930');
  path('M104 137 Q107 131 120 132 L113 134Z', '#80514b');
  finish(ctx);
}

export function drawMagnus(ctx) {
  const b = brushes(ctx);
  const { path, line, oval, gradient, pair } = b;
  hoodie(b, { rim: '#ffffff', cloth: '#e9edf7', fold: '#b4bfd6', lining: '#687592', cord: '#fffcf3' });
  // A small Norwegian fabric tab on the chest.
  path('M181 237 H204 V253 H181Z', '#d3404a');
  line('M189 237 V253 M181 245 H204', '#fff', 5);
  line('M189 237 V253 M181 245 H204', '#20375e', 2.5);
  ears(b, -4);
  path(
    'M128 31 C76 28 57 61 65 106 L70 133 Q72 149 85 162 L106 181 Q113 186 128 186 Q144 186 151 180 L173 160 Q185 147 187 129 L191 100 Q197 29 128 31Z',
    gradient(69, 82, 178, 155, '#ffdbbf', '#ffccb0', '#e99380'),
  );
  path('M72 88 Q129 50 180 76 L183 112 L166 127 Q151 122 143 120 L129 125 L108 119 L85 127 L77 113Z', '#ffe5cd73');
  // Angular jaw, warm stubble and cheek planes.
  path(
    'M69 121 Q76 136 93 134 Q102 128 113 131 Q131 135 144 130 Q158 130 166 135 Q181 130 188 116 L186 139 Q182 155 149 181 Q144 186 128 187 Q111 185 104 181 L83 162 Q70 151 69 121Z',
    '#a3534245',
  );
  path('M95 139 Q105 131 115 134 Q128 138 143 134 Q151 131 161 139 L143 163 Q128 171 115 164Z', '#ffcfafe0');
  path('M112 170 Q130 174 144 169 Q132 183 112 170Z', '#ffc4a5');
  pair(() => {
    oval(89, 123, 13, 6, '#f2675940', -0.2);
    path('M75 122 Q85 133 97 125 Q86 130 82 142Z', '#cc685e59');
    line('M104 128 Q94 131 93 139', '#ad584760', 1.8);
  });
  eyes(b, '#558296');
  path(
    'M80 94 Q87 85 98 85 L112 87 Q117 87 117 93 L97 91 L88 92Z M138 93 Q137 87 143 86 L163 85 L175 94 L160 91Z',
    '#563328',
  );
  path('M117 92 Q121 108 111 120 Q117 118 121 114Z M134 103 Q135 114 144 121 Q136 120 134 103Z', '#d8826d94');
  path('M113 122 Q123 120 128 123 Q134 119 143 122 Q139 128 128 129 Q116 128 113 122', '#cd7560');
  path('M123 107 Q128 110 133 108 L135 120 Q127 124 120 119Z', '#ffe6cb');
  line('M115 124 Q117 122 121 125 M135 125 Q140 122 141 124', '#a35745', 1.8);
  // Wide grin, with the shadow of the top lip over the teeth.
  path('M95 138 Q111 137 121 136 L128 137 L135 136 Q147 137 160 135 Q145 158 128 157 Q110 157 95 138Z', '#aa5043');
  path('M99 139 Q127 136 156 137 Q146 151 128 152 Q111 152 99 139Z', '#fffefa');
  line('M115 157 Q127 162 141 156', '#ed9c86', 2.8);
  line('M94 137 L98 141 M162 134 L158 138', '#ac5947', 2.2);
  // Uneven, broad chestnut waves. A loose forelock drops over one eyebrow.
  path(
    'M70 111 Q58 102 60 82 Q48 73 53 55 Q47 38 68 30 L66 18 Q81 24 97 16 Q114 3 134 12 C154 4 177 18 180 34 Q205 39 201 67 Q206 80 193 91 L187 111 Q182 101 183 86 Q164 78 166 56 Q153 64 137 64 Q145 77 129 88 Q134 75 123 72 Q108 80 95 72 Q91 76 94 82 Q84 83 79 78 Q72 83 70 111Z',
    gradient(86, 9, 134, 101, '#995f41', '#72422f', '#4a2c28'),
    '#995c49',
    1.4,
  );
  path('M59 70 Q40 37 84 32 Q65 22 70 18 Q80 30 118 16 Q89 43 73 36 Q58 42 59 70Z', '#ac724f');
  path(
    'M77 40 Q88 47 107 38 Q83 49 88 64 Q69 54 77 40 M108 28 Q134 2 158 17 Q133 11 129 26 Q125 32 108 28Z',
    '#b87750',
  );
  path('M97 51 C109 62 145 54 145 27 Q136 49 97 51 M60 74 Q54 52 73 43 Q57 66 78 77 Q69 80 68 92Z', '#52312a');
  path(
    'M92 50 Q108 58 137 39 Q118 64 92 50 M102 66 Q119 70 125 58 Q123 78 102 66 M160 23 Q174 31 165 49 Q181 39 160 23Z',
    '#9e6143',
  );
  path('M173 43 C185 31 204 56 193 68 Q194 51 180 50 Q181 67 191 72 Q169 70 173 43Z', '#95593f');
  path('M158 41 Q167 54 140 60 L124 68 Q141 69 130 86 Q144 79 136 63 Q156 61 158 41', '#47292a');
  line('M75 32 Q60 32 55 46 M97 16 Q112 5 128 12 M131 24 Q142 11 153 16', '#d39a68', 2.2);
  finish(ctx);
}

export function drawMittens(ctx) {
  const { path, line, oval, gradient, pair } = brushes(ctx);
  // Seated tabby, with forepaws framing a cream ruff.
  path(
    'M56 260 Q55 184 94 154 H162 Q198 186 200 260Z',
    gradient(114, 160, 101, 259, '#cb8348', '#f3bc79', '#ffe5b5'),
    '#ffedcd',
    3,
  );
  pair(() => {
    path('M63 204 Q74 214 98 218 Q77 221 61 214Z M59 227 Q71 238 98 239 Q73 244 57 237Z', '#d5864b');
    line('M93 222 Q90 239 92 258', '#c5784359', 3.2);
  });
  path(
    'M84 173 L172 173 L166 205 L153 214 L162 211 L151 232 L151 258 H105 L104 233 L92 215 L100 218 L89 202Z',
    gradient(128, 184, 128, 254, '#edc79e', '#fff2d9', '#fffaf1'),
  );
  path('M79 170 Q130 192 177 170 L174 189 Q128 208 82 189Z', '#c93844', '#81333a', 2);
  line('M85 188 Q127 205 171 188', '#ff8462', 2.7);
  // Small gold pawn charm, unique to this collar.
  oval(128, 201, 5, 5, '#92602d');
  path(
    'M122 213 C108 194 148 194 134 213 L139 224 H117Z',
    gradient(119, 207, 136, 224, '#fff494', '#ffc14c', '#dd8331'),
    '#97602e',
    2,
  );
  line('M122 214 H134 M118 222 H138', '#fff097', 2.5);
  oval(126, 206, 2.5, 2, '#ffffd3');

  ctx.save();
  ctx.translate(128, 112);
  ctx.rotate(-0.056);
  ctx.translate(-128, -112);
  path(
    'M41 84 Q28 11 45 12 Q63 12 94 42 L116 37 L110 31 Q126 30 136 37 L135 32 L161 41 Q195 10 211 12 Q228 13 215 85 L222 111 L217 108 L220 127 L213 123 Q211 165 157 177 L143 181 L132 187 L127 184 L121 188 L107 181 Q51 171 43 128 L35 133 L40 109 L34 113Z',
    gradient(87, 40, 150, 171, '#ffdd9b', '#f2b573', '#ffdfb4'),
    '#ffeed1',
    3.3,
  );
  pair(() => {
    // Ears, tufts and cheek stripes.
    path(
      'M45 83 Q36 23 47 21 Q60 21 84 47 L71 58 L71 50 L58 67 L55 57Z',
      gradient(57, 28, 61, 74, '#df8181', '#ffb2a0'),
    );
    path('M45 92 Q49 63 60 56 L59 67 Q65 54 77 53 L71 63 Q81 58 87 59 Q63 69 45 92', '#fff0d1');
    path(
      'M45 92 Q61 91 74 101 Q56 97 45 101Z M43 111 Q58 110 71 119 L45 120Z M46 130 Q57 126 72 128 L52 138Z',
      '#cc7943',
    );
    path('M75 150 Q55 116 72 88 Q80 69 103 77 Q118 81 128 105 V180 Q92 179 75 150Z', '#ffe8c7');
    path('M67 138 L45 132 L54 148 L47 147 Q59 167 108 177 L128 184 V137Z', '#fff0d8');
    path('M89 45 Q95 44 101 42 Q111 51 109 65 Q101 54 89 45', '#cc7d48');
    path('M110 46 Q118 49 121 58 L117 79 Q111 65 110 46Z', '#df9050');
  });
  path('M121 37 L127 46 L134 39 L128 78Z', '#cc7844');
  pair((side) => {
    path('M70 99 Q80 81 106 93 Q86 90 70 99', '#fff6dd');
    // Deep pupils with olive irises and two small reflections.
    oval(91, 116, 23, 23.5, '#fff8e4');
    oval(91, 115, 21.5, 22, gradient(91, 94, 91, 138, '#412d25', '#696324', '#b6ba54'));
    oval(91, 113, 18, 19, gradient(88, 95, 92, 133, '#311f24', '#19171e', '#393123'));
    path('M70 110 Q73 88 96 93 Q75 95 70 110Z', '#38251f');
    oval(91 - side * 6, 106, 5.3, 5.3, '#fffef2');
    oval(91 + side * 6, 122, 2.35, 2.35, '#f6ffc0');
    line('M80 131 Q86 136 96 134', '#ffed96', 1.8);
    oval(70, 140, 12, 5, '#ff9a856e', 0.08);
  });
  // Muzzle, whiskers and a rose-colored nose.
  path(
    'M94 156 C94 141 116 135 128 134 C140 135 162 141 162 156 C162 170 145 171 128 167 C114 171 94 170 94 156Z',
    '#fffaf1',
  );
  pair(() => {
    line('M91 149 Q52 137 19 143 M91 156 Q54 154 23 164 M94 161 Q58 169 39 182', '#fffae8', 2.1);
    oval(101, 150, 1.65, 1.65, '#d99f76');
    oval(106, 155, 1.25, 1.25, '#d99f76');
    oval(109, 149, 1.25, 1.25, '#d99f76');
  });
  line('M128 147 V157 M114 160 Q122 164 128 157 Q134 164 142 160', '#874047', 2.8);
  path(
    'M117 141 Q128 136 139 141 Q140 146 128 152 Q116 146 117 141Z',
    gradient(128, 139, 128, 151, '#ffa8a0', '#d15167'),
    '#b84d5a',
    1.45,
  );
  oval(125, 142, 3, 1.4, '#ffdfc9');
  ctx.restore();
  finish(ctx);
}

export function drawHikaru(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const b = brushes(ctx);
  const { path, line, oval, gradient, pair } = b;

  // Dark tropical shirt, open collar, and a few hand-drawn fruit prints.
  path(
    'M3 256 Q8 215 34 198 Q57 181 88 181 L128 201 L168 181 Q199 181 222 198 Q248 216 253 256Z',
    gradient(36, 188, 201, 258, '#49664b', '#293d39', '#1e292e'),
    '#17232a',
    3,
  );
  path('M94 150 H162 L164 192 L128 222 L91 192Z', gradient(102, 154, 152, 204, '#d99b74', '#f2bd96'));
  path('M81 178 L111 190 L128 214 L101 203 L80 188Z', '#b7b5a4', '#35433e', 2.5);
  path('M175 178 L145 190 L128 214 L155 203 L176 188Z', '#b7b5a4', '#35433e', 2.5);
  path('M112 193 L128 211 L144 193 L137 232 L128 239 L119 232Z', '#34433e');
  line('M128 218 V255', '#d7c7a6', 2);
  pair(() => {
    oval(128, 231, 2.4, 2.4, '#dbc99f');
    oval(128, 247, 2.4, 2.4, '#dbc99f');
  });

  const leaf = (cx, cy, scale, angle, color) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    path('M0 0 C-9 -14 -27 -22 -31 -45 C-8 -43 5 -28 0 0Z', color, '#263d2d', 1.6);
    line('M-1 -2 Q-14 -23 -27 -39', '#aac76b', 1.5);
    ctx.restore();
  };
  const pineapple = (cx, cy, scale) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    leaf(0, -13, 0.55, -0.5, '#81a949');
    leaf(2, -14, 0.55, 0.45, '#9cb957');
    leaf(0, -15, 0.48, 0, '#6d913d');
    path(
      'M-12 -12 Q0 -20 12 -12 L10 11 Q0 20 -10 11Z',
      gradient(-8, -12, 9, 14, '#ffd76e', '#e39028'),
      '#8d5527',
      1.8,
    );
    for (let yy = -8; yy <= 8; yy += 6) {
      line(`M-8 ${yy} L8 ${yy + 4}`, '#a96725', 1.15);
      line(`M8 ${yy} L-8 ${yy + 4}`, '#fff0a4', 1.05);
    }
    ctx.restore();
  };
  leaf(30, 222, 1.05, -0.95, '#78a34b');
  leaf(226, 222, 1.05, 0.95, '#78a34b');
  leaf(43, 251, 0.7, -1.0, '#a3bb4f');
  leaf(213, 251, 0.7, 1.0, '#a3bb4f');
  pineapple(63, 225, 1.1);
  pineapple(193, 222, 0.98);
  pineapple(119, 245, 0.72);

  // Ears and a relaxed, warm face.
  pair(() => {
    path('M70 96 Q58 90 61 111 Q63 129 77 131 L85 120Z', gradient(63, 98, 77, 128, '#e9ab88', '#c77d61'));
    oval(73, 112, 4.5, 7, '#bd7059');
  });
  path(
    'M128 31 C91 29 70 54 72 91 L76 126 Q80 152 99 166 Q112 177 128 178 Q145 177 158 165 Q177 150 181 125 L184 91 C186 54 165 29 128 31Z',
    gradient(88, 49, 157, 167, '#f6c9a4', '#eeb18b', '#ce866b'),
    '#5c3531',
    1.5,
  );
  // Full, soft-edged beard with a joined moustache.
  path(
    'M76 106 Q88 115 96 112 Q111 119 128 116 Q148 117 161 109 Q170 112 181 102 L178 133 Q172 158 151 171 Q140 181 128 185 Q112 181 102 172 Q82 159 77 137Z',
    gradient(94, 112, 148, 180, '#514846', '#342e2f', '#242326'),
    '#242225',
    2,
  );
  path('M88 137 Q100 158 123 162 Q103 159 91 148Z M168 132 Q159 155 141 164 Q160 154 170 143Z', '#73635a');
  pair(() => {
    path('M100 119 Q112 108 127 118 Q128 127 117 130 Q106 128 100 119Z', '#392c2b');
    path('M99 121 Q111 124 122 121 Q114 134 102 129Z', '#fffaf0');
    path('M98 116 Q104 106 116 107 L126 112 Q112 110 101 120Z', '#302827');
  });
  // Short brushed hair, with one small lifted wave instead of headphones.
  path(
    'M72 104 Q62 82 68 58 Q73 32 96 27 Q102 13 118 18 Q128 4 139 16 Q161 8 170 28 Q190 39 189 68 L182 106 L172 85 Q169 67 157 57 Q139 70 117 58 Q99 52 85 74 L80 101Z',
    gradient(85, 17, 162, 94, '#27252a', '#18171c', '#121319'),
    '#342d32',
    2,
  );
  path('M86 43 Q100 20 127 23 Q112 29 104 43 Q126 31 146 28 Q132 42 109 47Z', '#474147');
  path('M151 30 Q172 33 177 53 L170 47 Q166 38 151 30Z', '#3c383d');
  pair(() => {
    path('M83 91 Q97 82 116 90 L114 96 Q98 91 85 98Z', '#3a2b2c');
    path('M85 101 Q97 94 110 101 Q102 111 88 106Z', '#fff8ed');
    oval(99, 102, 4.3, 4.8, '#46362f');
    oval(100, 100, 1.5, 1.7, '#fff');
    path('M84 88 Q98 79 114 86 L116 90 Q101 84 87 93Z', '#272226');
    oval(91, 126, 10, 5.5, '#d97c6f40', -0.12);
  });
  path('M121 102 Q125 115 119 124 Q126 128 135 124 Q129 121 131 102Z', '#d38b70');
  line('M123 124 Q128 127 133 124', '#b96858', 1.5);
  path('M102 140 Q119 148 130 146 Q142 145 154 137 Q147 157 129 158 Q111 157 102 140Z', '#302829');
  path('M107 141 Q128 145 150 139 Q141 150 129 150 Q116 149 107 141Z', '#fffaf0');
  line('M115 159 Q129 165 141 157', '#ce8875', 2);
  line('M88 117 Q92 113 96 114 M160 113 Q166 111 170 116', '#775047', 1.2);
  finish(ctx);
}

export function drawMartin(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const { path, line, oval, gradient } = brushes(ctx);

  // A dark russet robe and long neck keep the small side-profile silhouette clear.
  path(
    'M2 258 Q8 217 39 196 Q70 178 106 179 L140 186 Q189 177 220 199 Q249 220 254 258Z',
    gradient(82, 186, 168, 258, '#784430', '#563022', '#382322'),
    '#2f201f',
    3,
  );
  path('M94 142 Q123 151 160 136 L167 201 Q139 220 99 202Z', gradient(104, 152, 157, 206, '#e2a184', '#bb705d'));
  path('M85 179 Q111 190 138 183 L121 211 Q97 208 78 193Z', '#9c563f', '#472b26', 2);
  path('M154 177 Q170 168 184 156 L190 178 Q174 196 146 202Z', '#a35b41', '#472b26', 2);

  // Short swept-back hair and a visible ear on the far side.
  path(
    'M69 111 Q54 84 64 56 Q74 26 112 22 Q153 15 181 38 Q202 55 194 91 L184 116 Q169 91 151 83 Q132 72 111 87 Q89 92 77 121Z',
    gradient(84, 24, 165, 98, '#51474a', '#29252a', '#393034'),
    '#272227',
    2,
  );
  path('M76 48 Q96 22 130 27 Q108 36 93 54 Q121 38 150 37 Q129 51 105 60Z', '#6a5c5b');
  path('M144 27 Q177 32 184 60 Q172 46 158 44Z', '#75635e');
  oval(178, 112, 14, 19, gradient(168, 103, 188, 125, '#f0b494', '#c77c66'));
  oval(179, 112, 5, 8, '#b96855');

  // Three-quarter face turned toward the left: strong brow, long nose, one dominant eye.
  path(
    'M105 39 Q139 31 165 51 Q181 65 179 94 L176 129 Q171 150 151 164 Q131 177 111 164 L91 153 Q78 145 77 127 L67 119 Q58 114 67 106 L78 96 Q75 76 84 57Z',
    gradient(88, 48, 151, 161, '#ffe0bd', '#eeb28e', '#d88c75'),
    '#62423b',
    1.7,
  );
  path('M80 75 Q88 59 101 57 L94 91 L82 101Z', '#f7cba8');
  path('M147 81 Q163 83 170 104 L163 119 Q156 105 144 104Z', '#cc826c38');
  // Profile nose, with a subtle tip and nostril.
  path(
    'M91 82 Q84 99 68 107 Q62 112 73 116 L91 118 Q99 114 96 106Z',
    gradient(74, 100, 91, 117, '#ffd2ad', '#df9279'),
    '#a75f54',
    1.5,
  );
  line('M70 112 Q76 115 82 113', '#ab6457', 1.8);
  path('M85 87 Q97 78 111 85 Q103 90 91 91Z', '#39282a');
  oval(99, 94, 7.6, 5.8, '#fffaf0');
  oval(96, 94, 3.8, 4.4, '#382a29');
  oval(95.5, 92.7, 1.3, 1.3, '#fff');
  path('M82 83 Q93 73 110 79 L115 84 Q99 79 85 89Z', '#34282c');
  // A full, broad beard joins into the moustache and tapers to the chest.
  path(
    'M77 117 Q92 124 104 118 Q119 123 135 117 Q155 116 172 104 L176 132 Q166 157 146 168 Q132 181 119 189 Q103 180 92 169 Q78 157 76 137Z',
    gradient(92, 119, 145, 182, '#30292b', '#17191e', '#292225'),
    '#1b1a1e',
    2.4,
  );
  path('M86 137 Q96 159 119 174 Q98 164 87 149Z M160 130 Q154 153 137 166 Q154 154 166 138Z', '#514044');
  path(
    'M81 119 Q95 108 110 115 Q118 120 129 114 Q145 108 161 116 Q151 131 135 128 Q119 122 107 130 Q93 131 81 119Z',
    '#282125',
  );
  path('M83 119 Q99 118 109 121 Q101 130 92 127Z', '#fff6e8');
  path('M88 139 Q103 143 117 138 Q111 150 98 148Z', '#bc6758');
  line('M92 149 Q102 153 111 148', '#d99c80', 2);
  // A few etched beard strands catch the light.
  line('M97 151 Q105 164 115 169 M145 137 Q140 151 132 157 M123 157 V172', '#746064', 1.4);
  finish(ctx);
}

export function drawEngine32(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const { path, line, oval, gradient } = brushes(ctx);
  const metal = gradient(86, 38, 174, 219, '#f1f3f0', '#aeb4b4', '#72787c');

  // Five bright pins on each edge, with inset bands for the metallic step.
  for (let i = 0; i < 5; i++) {
    const px = 68 + i * 25,
      py = 39 + i * 39;
    path(`M${px} 9 H${px + 14} V45 H${px}Z`, '#292d31');
    path(`M${px + 2} 10 H${px + 12} V39 H${px + 2}Z`, metal, '#41464a', 1.4);
    path(`M${px + 2} 27 H${px + 12} V34 H${px + 2}Z`, '#8d9395');
    path(`M${px} 211 H${px + 14} V247 H${px}Z`, '#292d31');
    path(`M${px + 2} 217 H${px + 12} V246 H${px + 2}Z`, metal, '#41464a', 1.4);
    path(`M${px + 2} 221 H${px + 12} V229 H${px + 2}Z`, '#858b8f');

    path(`M9 ${py} H45 V${py + 14} H9Z`, '#292d31');
    path(`M10 ${py + 2} H39 V${py + 12} H10Z`, metal, '#41464a', 1.4);
    path(`M27 ${py + 2} H34 V${py + 12} H27Z`, '#898f92');
    path(`M211 ${py} H247 V${py + 14} H211Z`, '#292d31');
    path(`M217 ${py + 2} H246 V${py + 12} H217Z`, metal, '#41464a', 1.4);
    path(`M221 ${py + 2} H229 V${py + 12} H221Z`, '#898f92');
  }

  // Heavy square package, recessed screen and tiny status notch.
  path('M60 42 Q60 30 73 30 H183 Q196 30 196 43 V213 Q196 226 183 226 H73 Q60 226 60 213Z', '#202428');
  path(
    'M52 42 Q52 31 66 31 H190 Q204 31 204 45 V211 Q204 225 190 225 H66 Q52 225 52 211Z',
    gradient(76, 32, 181, 225, '#53585c', '#34393d', '#222629'),
    '#1a1d20',
    3.5,
  );
  path(
    'M65 54 Q65 47 74 47 H182 Q191 47 191 56 V200 Q191 209 182 209 H74 Q65 209 65 200Z',
    '#34393d',
    '#25292c',
    2,
  );
  path(
    'M74 55 H177 L189 67 V190 Q189 201 178 201 H76 Q70 201 70 193 V62Z',
    gradient(82, 55, 161, 203, '#464c50', '#3d4246', '#34393d'),
  );
  // The clipped green corner is the chip's single bright accent.
  path('M160 55 H181 Q188 55 188 63 V86Z', '#b2d14a');
  path('M160 55 L188 83', null, '#d5e58b', 2);
  // Inner bevel and restrained glass highlight.
  line('M76 62 H151 M76 62 V185', '#777d80', 1.4);
  path('M78 73 Q78 69 82 68 H105 L83 90 H78Z', '#ffffff14');
  oval(67, 46, 2.4, 2.4, '#abb0b1');
  oval(189, 46, 2.4, 2.4, '#171a1c');
  oval(67, 210, 2.4, 2.4, '#171a1c');
  oval(189, 210, 2.4, 2.4, '#a4aaab');

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 66px "Russo One", system-ui, sans-serif';
  ctx.fillStyle = '#292d30';
  ctx.fillText('32', 130, 128);
  ctx.fillStyle = gradient(105, 93, 157, 158, '#eef0ed', '#c5c9c8', '#a7adae');
  ctx.fillText('32', 126, 124);
  ctx.restore();
  finish(ctx);
}
