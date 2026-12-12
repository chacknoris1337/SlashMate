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
