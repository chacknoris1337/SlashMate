import { drawEngine32, drawGotham, drawHikaru, drawMagnus, drawMartin, drawMittens } from './portraits.js';

// Original procedural chess pieces, avatars and lobby illustrations.
function makeCanvas(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.lineJoin = 'round';
  x.lineCap = 'round';
  f(x);
  return c;
}

function drawPiece(x, type, fill, line) {
  x.fillStyle = fill;
  x.strokeStyle = line;
  x.lineJoin = 'round';
  x.lineCap = 'round';
  const shape = (draw, width = 4.5) => {
    x.beginPath(); draw(); x.closePath(); x.fillStyle = fill; x.strokeStyle = line; x.lineWidth = width; x.fill(); x.stroke();
  };
  const stroke = (draw, width = 3.5, color = line) => {
    x.beginPath(); draw(); x.lineWidth = width; x.strokeStyle = color; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke();
  };
  const dot = (cx, cy, r = 4, color = line) => {
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = color; x.fill();
  };
  const base = () => {
    shape(() => { x.moveTo(53, 140); x.lineTo(127, 140); x.quadraticCurveTo(139, 141, 141, 153); x.lineTo(141, 169); x.lineTo(39, 169); x.lineTo(39, 153); x.quadraticCurveTo(41, 141, 53, 140); }, 5);
    stroke(() => { x.moveTo(53, 149); x.quadraticCurveTo(90, 144, 127, 149); }, 3, line);
    shape(() => { x.moveTo(39, 167); x.quadraticCurveTo(90, 173, 141, 167); x.lineTo(140, 178); x.lineTo(40, 178); }, 4);
  };
  const body = () => shape(() => {
    x.moveTo(64, 139); x.quadraticCurveTo(73, 118, 75, 91); x.quadraticCurveTo(76, 77, 90, 77);
    x.quadraticCurveTo(104, 77, 105, 91); x.quadraticCurveTo(107, 118, 116, 139); x.closePath();
  });
  const head = (cx = 90, cy = 58, rx = 23, ry = rx) => {
    x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fillStyle = fill; x.strokeStyle = line; x.lineWidth = 4.5; x.fill(); x.stroke();
  };
  const pawn = (withBase = true) => { body(); x.beginPath(); x.roundRect(67, 78, 46, 10, 5); x.fillStyle = fill; x.strokeStyle = line; x.lineWidth = 4; x.fill(); x.stroke(); head(); if (withBase) base(); };
  const crown = (y = 55, small = false) => {
    const s = small ? 0.7 : 1;
    x.save(); x.translate(90, y); x.scale(s, s); x.translate(-90, -y);
    shape(() => { x.moveTo(65, 54); x.lineTo(60, 31); x.lineTo(76, 43); x.lineTo(90, 22); x.lineTo(104, 43); x.lineTo(120, 31); x.lineTo(115, 54); });
    stroke(() => { x.moveTo(68, 51); x.lineTo(112, 51); }, 3);
    x.restore();
  };
  const bishopHat = () => {
    shape(() => { x.moveTo(69, 77); x.quadraticCurveTo(68, 51, 76, 36); x.lineTo(90, 16); x.lineTo(104, 36); x.quadraticCurveTo(112, 53, 111, 77); x.quadraticCurveTo(90, 84, 69, 77); });
    stroke(() => { x.moveTo(79, 38); x.lineTo(101, 63); x.moveTo(101, 38); x.lineTo(79, 63); }, 3);
  };
  const turret = () => {
    shape(() => { x.moveTo(58, 119); x.lineTo(63, 86); x.lineTo(117, 86); x.lineTo(122, 119); x.lineTo(132, 140); x.lineTo(48, 140); });
    shape(() => { x.moveTo(65, 86); x.lineTo(65, 67); x.lineTo(115, 67); x.lineTo(115, 86); });
    stroke(() => { x.moveTo(72, 97); x.lineTo(108, 97); x.moveTo(90, 70); x.lineTo(90, 82); }, 3);
    base();
  };

  if (type === 'wall') {
    const blocks = [[12,25,82,52],[98,25,82,52],[184,25,82,52],[270,25,78,52],[54,81,82,52],[140,81,82,52],[226,81,82,52],[12,137,82,37],[98,137,82,37],[184,137,82,37],[270,137,78,37]];
    blocks.forEach(([a,b,c,d]) => { x.beginPath(); x.roundRect(a,b,c,d,4); x.fillStyle=fill; x.strokeStyle=line; x.lineWidth=4; x.fill(); x.stroke(); });
    return;
  }
  if (type === 'archer' || type === 'archerstone') {
    x.save(); x.translate(0, 120);
    base();
    shape(() => { x.moveTo(63, 139); x.lineTo(73, 79); x.lineTo(107, 79); x.lineTo(117, 139); });
    head(90, 55, 18, 20);
    stroke(() => { x.moveTo(54, 87); x.quadraticCurveTo(29, 53, 53, 26); x.moveTo(53, 26); x.lineTo(53, 90); x.lineTo(78, 65); }, 4);
    stroke(() => { x.moveTo(82, 82); x.lineTo(126, 104); x.lineTo(95, 104); }, 3);
    if (type === 'archerstone') stroke(() => { x.moveTo(70, 112); x.lineTo(110, 112); }, 4);
    x.restore(); return;
  }
  if (type === 'duck') {
    shape(() => { x.moveTo(34, 135); x.quadraticCurveTo(45, 110, 88, 111); x.lineTo(111, 91); x.quadraticCurveTo(131, 72, 148, 84); x.lineTo(169, 94); x.lineTo(145, 106); x.quadraticCurveTo(136, 142, 95, 150); x.lineTo(48, 148); });
    x.beginPath(); x.arc(134, 82, 19, 0, Math.PI * 2); x.fillStyle = fill; x.strokeStyle = line; x.lineWidth = 4; x.fill(); x.stroke();
    shape(() => { x.moveTo(149, 82); x.lineTo(169, 87); x.lineTo(150, 92); }, 3); dot(139, 78, 2.8); base(); return;
  }
  if (type === 'freeze' || type === 'jumppot' || type === 'fire') {
    shape(() => { x.moveTo(78, 35); x.lineTo(102, 35); x.lineTo(102, 55); x.quadraticCurveTo(132, 73, 131, 112); x.quadraticCurveTo(130, 149, 90, 153); x.quadraticCurveTo(50, 149, 49, 112); x.quadraticCurveTo(48, 73, 78, 55); });
    shape(() => { x.moveTo(73, 25); x.lineTo(107, 25); x.lineTo(107, 38); x.lineTo(73, 38); });
    if (type === 'freeze') stroke(() => { x.moveTo(90, 83); x.lineTo(90, 126); x.moveTo(71, 94); x.lineTo(109, 116); x.moveTo(109, 94); x.lineTo(71, 116); }, 4);
    else if (type === 'fire') shape(() => { x.moveTo(90, 136); x.quadraticCurveTo(64, 119, 83, 93); x.quadraticCurveTo(85, 110, 96, 104); x.quadraticCurveTo(114, 116, 90, 136); }, 3);
    else stroke(() => { x.moveTo(90, 130); x.lineTo(90, 92); x.moveTo(75, 106); x.lineTo(90, 92); x.lineTo(105, 106); }, 4);
    return;
  }
  if (type === 'cannon') {
    x.save(); x.translate(78, 95); x.rotate(-.38);
    shape(() => { x.roundRect(-12, -23, 90, 43, 15); });
    shape(() => { x.roundRect(68, -29, 17, 55, 5); });
    x.restore();
    shape(() => { x.moveTo(48, 114); x.lineTo(130, 114); x.lineTo(123, 138); x.lineTo(55, 138); });
    x.beginPath(); x.arc(65, 143, 12, 0, Math.PI*2); x.fillStyle=fill; x.strokeStyle=line; x.lineWidth=4; x.fill(); x.stroke();
    x.beginPath(); x.arc(115, 143, 12, 0, Math.PI*2); x.fillStyle=fill; x.strokeStyle=line; x.lineWidth=4; x.fill(); x.stroke(); return;
  }
  if (type === 'tree' || type === 'sapling') {
    base(); shape(() => { x.moveTo(79, 141); x.lineTo(84, 92); x.lineTo(96, 92); x.lineTo(101, 141); });
    stroke(() => { x.moveTo(90, 106); x.lineTo(61, 77); x.lineTo(50, 48); x.moveTo(61, 77); x.lineTo(42, 76); x.moveTo(91, 98); x.lineTo(118, 69); x.lineTo(131, 39); x.moveTo(118,69); x.lineTo(139,66); x.moveTo(89,91); x.lineTo(88,57); }, 7);
    if (type==='sapling') { stroke(() => { x.moveTo(75,115); x.lineTo(62,103); x.moveTo(99,114); x.lineTo(111,102); }, 4); }
    return;
  }
  if (type === 'reserve' || type === 'dknight') {
    x.save(); x.translate(-31, 3); x.scale(.72,.72); pawn(); x.restore();
    x.save(); x.translate(31, 3); x.scale(.72,.72); if (type==='reserve') { body(); head(90,58,23,23); base(); stroke(() => { x.moveTo(112,103); x.lineTo(135,80); }, 5); } else { shape(() => { x.moveTo(66, 95); x.lineTo(74,58); x.lineTo(104,58); x.lineTo(115,94); x.lineTo(100,105); x.lineTo(78,105); }); head(91,48,22,18); base(); } x.restore(); return;
  }
  if (type === 'checker' || type === 'damka') {
    x.beginPath(); x.ellipse(90, 129, 52, 25, 0, 0, Math.PI*2); x.fillStyle=fill; x.strokeStyle=line; x.lineWidth=5; x.fill(); x.stroke();
    x.beginPath(); x.ellipse(90, 112, 52, 25, 0, 0, Math.PI*2); x.fillStyle=fill; x.strokeStyle=line; x.lineWidth=5; x.fill(); x.stroke();
    stroke(() => { x.ellipse(90, 112, 32, 12, 0, 0, Math.PI*2); }, 3);
    if(type==='damka') crown(86,.7); return;
  }
  if (type === 'rook' || type === 'dabbaba') { turret(); return; }
  if (type === 'queen' || type === 'king' || type === 'ferz') {
    body();
    if(type==='queen') { head(90,63,17,17); crown(44); stroke(() => { x.moveTo(68,72); x.lineTo(112,72); }, 3); }
    else if(type==='king') { head(90,64,20,21); shape(() => { x.roundRect(85,15,10,40,3); x.roundRect(73,29,34,9,3); }, 4); }
    else { head(90,58,19,20); crown(43,.82); stroke(() => { x.moveTo(108,94); x.lineTo(145,87); x.lineTo(147,94); x.lineTo(116,102); }, 4); }
    base(); return;
  }
  if (type === 'chancellor') {
    body();
    shape(() => { x.moveTo(68, 64); x.lineTo(68, 45); x.quadraticCurveTo(90, 29, 112, 45); x.lineTo(112, 64); x.lineTo(68, 64); });
    stroke(() => { x.moveTo(72, 58); x.lineTo(108, 58); }, 3);
    stroke(() => { x.moveTo(96, 94); x.lineTo(149, 82); x.lineTo(153, 89); x.lineTo(103, 104); x.moveTo(111, 103); x.lineTo(107, 117); }, 5);
    base(); return;
  }
  if (type === 'torpedo') {
    x.save(); x.translate(90, 81); x.rotate(-.18);
    shape(() => { x.moveTo(-17, 55); x.lineTo(-15, -26); x.quadraticCurveTo(0, -52, 15, -26); x.lineTo(17, 55); });
    shape(() => { x.moveTo(-15, 18); x.lineTo(-37, 46); x.lineTo(-15, 41); });
    shape(() => { x.moveTo(15, 18); x.lineTo(37, 46); x.lineTo(15, 41); });
    stroke(() => { x.moveTo(0, -31); x.lineTo(0, 35); }, 3);
    x.restore(); base(); return;
  }
  if (type === 'bishop' || type === 'wizard' || type === 'mage' || type === 'archbishop' || type === 'dragonbishop') {
    body(); bishopHat();
    if(type==='archbishop') stroke(() => { x.moveTo(53,98); x.lineTo(139,81); x.moveTo(137,81); x.lineTo(158,77); }, 4);
    if(type==='dragonbishop') {
      shape(() => { x.moveTo(72,94); x.lineTo(35,66); x.lineTo(48,109); x.lineTo(32,110); x.lineTo(61,127); x.lineTo(77,117); });
      shape(() => { x.moveTo(108,94); x.lineTo(145,66); x.lineTo(132,109); x.lineTo(148,110); x.lineTo(119,127); x.lineTo(103,117); });
    }
    base(); return;
  }
  if (type === 'knight' || type === 'jumper' || type === 'grasshopper') {
    if(type==='grasshopper') {
      shape(() => { x.moveTo(47,108); x.quadraticCurveTo(60,77,91,76); x.quadraticCurveTo(122,74,140,91); x.lineTo(156,94); x.lineTo(136,104); x.quadraticCurveTo(110,111,96,125); x.lineTo(61,130); });
      x.beginPath(); x.arc(51,91,17,0,Math.PI*2); x.fillStyle=fill; x.strokeStyle=line; x.lineWidth=4; x.fill(); x.stroke(); dot(47,88,3);
      stroke(() => { x.moveTo(47,76); x.quadraticCurveTo(34,52,52,37); x.moveTo(56,75); x.quadraticCurveTo(61,54,75,47); x.moveTo(78,116); x.lineTo(65,142); x.moveTo(95,115); x.lineTo(102,141); x.moveTo(118,105); x.lineTo(138,129); }, 4);
    } else {
      shape(() => { x.moveTo(55,137); x.lineTo(64,95); x.lineTo(59,72); x.lineTo(70,48); x.lineTo(93,31); x.lineTo(121,42); x.lineTo(127,65); x.lineTo(112,81); x.lineTo(128,103); x.lineTo(119,137); });
      stroke(() => { x.moveTo(70,54); x.lineTo(80,71); x.lineTo(110,76); x.moveTo(81,104); x.lineTo(105,104); }, 4);
      if(type==='jumper') stroke(() => { x.moveTo(48,55); x.quadraticCurveTo(89,13,132,55); }, 3);
    }
    base(); return;
  }
  if (type === 'camel' || type === 'buffalo' || type === 'alfil' || type === 'weasel') {
    if(type==='alfil') {
      shape(() => { x.moveTo(63,139); x.quadraticCurveTo(57,111,68,88); x.quadraticCurveTo(53,74,57,55); x.quadraticCurveTo(66,35,90,39); x.quadraticCurveTo(116,36,124,58); x.quadraticCurveTo(127,77,111,89); x.quadraticCurveTo(121,113,116,139); });
      shape(() => { x.moveTo(66,60); x.quadraticCurveTo(39,50,46,86); x.quadraticCurveTo(50,104,69,103); });
      shape(() => { x.moveTo(114,60); x.quadraticCurveTo(141,50,134,86); x.quadraticCurveTo(130,104,111,103); });
      stroke(() => { x.moveTo(108,78); x.bezierCurveTo(126,91,117,111,106,118); x.bezierCurveTo(96,126,105,137,117,130); }, 7);
      dot(80,64,3); dot(99,64,3);
    } else if(type==='weasel') {
      shape(() => { x.moveTo(54,137); x.quadraticCurveTo(61,111,70,89); x.lineTo(68,57); x.lineTo(83,71); x.lineTo(95,43); x.lineTo(111,68); x.lineTo(132,56); x.lineTo(125,92); x.quadraticCurveTo(146,102,151,118); x.quadraticCurveTo(124,127,110,111); x.lineTo(96,137); });
      dot(91,78,3); stroke(() => { x.moveTo(104,103); x.quadraticCurveTo(137,92,151,113); },4);
    } else {
      shape(() => { x.moveTo(39,138); x.quadraticCurveTo(46,119,52,99); x.quadraticCurveTo(54,75,67,76); x.quadraticCurveTo(77,48,91,57); x.quadraticCurveTo(107,46,112,75); x.quadraticCurveTo(131,79,134,104); x.lineTo(143,134); });
      if(type==='buffalo') { shape(() => { x.moveTo(106,77); x.quadraticCurveTo(110,45,139,45); x.quadraticCurveTo(126,61,129,83); }); stroke(() => { x.moveTo(109,80); x.lineTo(99,65); x.moveTo(115,80); x.lineTo(128,66); }, 4); }
      else stroke(() => { x.moveTo(72,81); x.lineTo(75,66); x.moveTo(108,81); x.lineTo(110,66); }, 4);
    }
    base(); return;
  }
  if (type === 'amazon' || type === 'samurai' || type === 'sergeant' || type === 'angel' || type === 'stonegen' || type === 'alibaba' || type === 'berolina') {
    pawn(false);
    if(type==='angel') {
      shape(() => { x.moveTo(65,86); x.lineTo(31,60); x.lineTo(47,96); x.lineTo(31,94); x.lineTo(58,118); x.lineTo(75,108); });
      shape(() => { x.moveTo(115,86); x.lineTo(149,60); x.lineTo(133,96); x.lineTo(149,94); x.lineTo(122,118); x.lineTo(105,108); });
      stroke(() => { x.ellipse(90,31,20,6,0,0,Math.PI*2); }, 3);
    }
    if(type==='stonegen' || type==='sergeant') {
      shape(() => { x.moveTo(93,78); x.lineTo(139,83); x.lineTo(137,126); x.quadraticCurveTo(117,141,94,126); });
      stroke(() => { x.moveTo(116,85); x.lineTo(116,131); x.moveTo(96,106); x.lineTo(136,106); }, 3, line);
    }
    if(type==='samurai') {
      shape(() => { x.moveTo(63,53); x.quadraticCurveTo(90,18,117,53); x.lineTo(119,62); x.lineTo(61,62); });
      stroke(() => { x.moveTo(57,65); x.lineTo(123,65); }, 4);
    }
    if(type==='amazon') stroke(() => { x.moveTo(60,93); x.lineTo(43,50); x.moveTo(120,93); x.lineTo(138,50); }, 5);
    if(type==='alibaba') {
      shape(() => { x.moveTo(66,54); x.quadraticCurveTo(70,22,92,23); x.quadraticCurveTo(114,22,118,54); x.lineTo(109,49); x.lineTo(90,41); x.lineTo(73,50); });
      stroke(() => { x.moveTo(129,32); x.lineTo(139,148); x.moveTo(122,33); x.lineTo(136,31); }, 4);
    }
    if(type==='berolina') stroke(() => { x.moveTo(105,98); x.lineTo(144,106); x.lineTo(128,115); x.lineTo(142,122); }, 4);
    base(); return;
  }
  if (type === 'chess' || type === 'pawn' || type === 'peasant' || type === 'soldier' || type === 'clone' || type === 'lady' || type === 'recruit') {
    pawn(false);
    if(type==='soldier') { x.beginPath(); x.arc(90,57,25,Math.PI,0); x.closePath(); x.fillStyle=fill; x.strokeStyle=line; x.lineWidth=4; x.fill(); x.stroke(); }
    if(type==='peasant') stroke(() => { x.moveTo(117,100); x.lineTo(137,129); }, 4);
    if(type==='clone') stroke(() => { x.moveTo(78,54); x.lineTo(100,62); }, 3);
    if(type==='lady') crown(28, true);
    return;
  }
  // Unknown future pieces get the same clean two-tone pawn silhouette.
  pawn();
}
function drawSword(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 6;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.moveTo(35, 4);
  x.lineTo(52, 54);
  x.lineTo(50, 160);
  x.lineTo(20, 160);
  x.lineTo(18, 54);
  x.closePath();
  fs();
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(35, 30);
  x.lineTo(35, 150);
  x.stroke();
  x.lineWidth = 6;
  x.beginPath();
  x.moveTo(2, 168);
  x.quadraticCurveTo(35, 150, 68, 168);
  x.lineTo(68, 178);
  x.quadraticCurveTo(35, 162, 2, 178);
  x.closePath();
  fs();
  x.beginPath();
  x.roundRect(27, 178, 16, 36, 5);
  fs();
  x.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    x.beginPath();
    x.moveTo(27, 186 + i * 9);
    x.lineTo(43, 192 + i * 9);
    x.stroke();
  }
  x.lineWidth = 6;
  x.beginPath();
  x.arc(35, 224, 9, 0, Math.PI * 2);
  fs();
}
function drawStick(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 6;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.roundRect(10, 8, 20, 164, 9);
  fs();
  x.lineWidth = 3;
  [50, 90, 130].forEach((y) => {
    x.beginPath();
    x.moveTo(10, y);
    x.lineTo(30, y + 8);
    x.stroke();
  });
}
function drawSaber(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 6;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.moveTo(42, 6);
  x.quadraticCurveTo(84, 72, 60, 164);
  x.lineTo(38, 164);
  x.quadraticCurveTo(54, 80, 42, 6);
  x.closePath();
  fs();
  x.beginPath();
  x.roundRect(20, 164, 52, 11, 5);
  fs();
  x.beginPath();
  x.roundRect(34, 175, 16, 34, 5);
  fs();
  x.beginPath();
  x.arc(42, 216, 8, 0, Math.PI * 2);
  fs();
}
function drawKatana(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 5;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.moveTo(34, 4);
  x.quadraticCurveTo(52, 100, 40, 178);
  x.lineTo(24, 178);
  x.quadraticCurveTo(32, 100, 34, 4);
  x.closePath();
  fs();
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(34, 20);
  x.quadraticCurveTo(42, 100, 32, 172);
  x.stroke();
  x.lineWidth = 5;
  x.beginPath();
  x.ellipse(32, 182, 20, 7, 0, 0, Math.PI * 2);
  fs();
  x.beginPath();
  x.roundRect(24, 188, 16, 46, 5);
  fs();
  x.lineWidth = 2;
  [196, 206, 216, 226].forEach((py) => {
    x.beginPath();
    x.moveTo(24, py);
    x.lineTo(40, py + 6);
    x.stroke();
  });
  x.lineWidth = 5;
  x.beginPath();
  x.arc(32, 240, 7, 0, Math.PI * 2);
  fs();
}
function drawBow(x, f, l) {
  x.lineCap = 'round';
  x.strokeStyle = l;
  x.lineWidth = 11;
  x.beginPath();
  x.arc(-50, 100, 100, -1.0, 1.0, false);
  x.stroke();
  x.strokeStyle = f;
  x.lineWidth = 5;
  x.beginPath();
  x.arc(-50, 100, 100, -1.0, 1.0, false);
  x.stroke();
  x.strokeStyle = l;
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(3, 15);
  x.lineTo(3, 185);
  x.stroke();
  x.beginPath();
  x.roundRect(0, 94, 16, 12, 4);
  x.fillStyle = l;
  x.fill();
}
function drawKnife(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 5;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.moveTo(20, 4);
  x.lineTo(33, 32);
  x.lineTo(31, 78);
  x.lineTo(9, 78);
  x.lineTo(7, 32);
  x.closePath();
  fs();
  x.beginPath();
  x.roundRect(3, 78, 34, 9, 3);
  fs();
  x.beginPath();
  x.roundRect(14, 87, 12, 32, 4);
  fs();
  x.beginPath();
  x.arc(20, 124, 6, 0, Math.PI * 2);
  fs();
}
function drawSpear(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 5;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.roundRect(18, 22, 190, 12, 5);
  fs();
  [60, 110, 160].forEach((px) => {
    x.beginPath();
    x.roundRect(px, 19, 9, 18, 2);
    fs();
  });
  x.beginPath();
  x.roundRect(204, 17, 14, 22, 3);
  fs();
  x.beginPath();
  x.moveTo(216, 28);
  x.quadraticCurveTo(234, 4, 274, 28);
  x.quadraticCurveTo(234, 52, 216, 28);
  x.closePath();
  fs();
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(224, 28);
  x.lineTo(264, 28);
  x.stroke();
  x.lineWidth = 5;
  x.beginPath();
  x.arc(14, 28, 8, 0, Math.PI * 2);
  fs();
}
function drawRifle(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 4;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.moveTo(8, 36);
  x.lineTo(40, 32);
  x.lineTo(104, 34);
  x.lineTo(104, 52);
  x.lineTo(56, 58);
  x.lineTo(14, 68);
  x.closePath();
  fs();
  x.beginPath();
  x.roundRect(98, 28, 64, 24, 4);
  fs();
  x.beginPath();
  x.roundRect(160, 33, 112, 10, 3);
  fs();
  [190, 224].forEach((px) => {
    x.beginPath();
    x.roundRect(px, 29, 8, 18, 2);
    fs();
  });
  x.beginPath();
  x.roundRect(268, 29, 18, 18, 3);
  fs();
  x.beginPath();
  x.roundRect(160, 43, 74, 10, 4);
  fs();
  x.beginPath();
  x.roundRect(110, 14, 76, 12, 5);
  fs();
  x.beginPath();
  x.arc(114, 20, 5, 0, Math.PI * 2);
  fs();
  x.beginPath();
  x.roundRect(124, 52, 16, 18, 3);
  fs();
  x.lineWidth = 3;
  x.beginPath();
  x.arc(112, 58, 8, 0, Math.PI);
  x.stroke();
}

function drawTurretHead(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 6;
  x.beginPath();
  x.roundRect(48, 62, 104, 44, 12);
  x.fill();
  x.stroke();
  x.beginPath();
  x.arc(100, 62, 48, Math.PI, 0);
  x.closePath();
  x.fill();
  x.stroke();
  x.beginPath();
  x.roundRect(128, 52, 62, 16, 6);
  x.fill();
  x.stroke();
  x.beginPath();
  x.arc(100, 82, 10, 0, Math.PI * 2);
  x.stroke();
}
function drawMachineGun(x, f, l) {
  drawRifle(x, f, l);
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 4;
  x.beginPath();
  x.roundRect(148, 48, 46, 20, 5);
  x.fill();
  x.stroke();
  x.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    x.beginPath();
    x.arc(155 + i * 10, 67, 3, 0, Math.PI * 2);
    x.fill();
    x.stroke();
  }
}
function drawPistol(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 4;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.moveTo(16, 26);
  x.lineTo(48, 26);
  x.lineTo(58, 58);
  x.lineTo(30, 60);
  x.closePath();
  fs();
  x.beginPath();
  x.roundRect(16, 12, 86, 18, 5);
  fs();
  x.beginPath();
  x.roundRect(98, 16, 28, 10, 3);
  fs();
  x.beginPath();
  x.roundRect(10, 8, 12, 10, 2);
  fs();
  x.lineWidth = 3;
  x.beginPath();
  x.arc(54, 32, 8, 0, Math.PI);
  x.stroke();
}
function drawShotgun(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 4;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.moveTo(6, 34);
  x.lineTo(50, 28);
  x.lineTo(110, 32);
  x.lineTo(110, 54);
  x.lineTo(56, 60);
  x.lineTo(10, 74);
  x.closePath();
  fs();
  x.beginPath();
  x.roundRect(106, 24, 60, 34, 5);
  fs();
  x.beginPath();
  x.roundRect(164, 24, 126, 13, 4);
  fs();
  x.beginPath();
  x.roundRect(164, 40, 126, 13, 4);
  fs();
  x.beginPath();
  x.roundRect(282, 22, 12, 34, 3);
  fs();
  x.beginPath();
  x.roundRect(170, 54, 70, 14, 6);
  fs();
  x.beginPath();
  x.arc(292, 20, 3, 0, Math.PI * 2);
  fs();
  x.lineWidth = 3;
  x.beginPath();
  x.arc(124, 62, 9, 0, Math.PI);
  x.stroke();
}

function drawStaff(x, f, l) {
  x.fillStyle = f;
  x.strokeStyle = l;
  x.lineWidth = 5;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  x.beginPath();
  x.roundRect(20, 44, 12, 184, 5);
  fs();
  x.beginPath();
  x.arc(26, 28, 20, 0, Math.PI * 2);
  fs();
  x.beginPath();
  x.arc(26, 28, 8, 0, Math.PI * 2);
  x.fillStyle = l;
  x.fill();
  x.fillStyle = f;
  x.beginPath();
  x.roundRect(14, 60, 24, 8, 3);
  fs();
}
function drawModeIcon(g, mode, cx, cy, k) {
  if (mode === 'standard') {
    g.fillStyle(0xead8b7, 1);
    g.fillRect(cx - 40 * k, cy - 40 * k, 40 * k, 40 * k);
    g.fillRect(cx, cy, 40 * k, 40 * k);
    g.fillStyle(0x8b5e3c, 1);
    g.fillRect(cx, cy - 40 * k, 40 * k, 40 * k);
    g.fillRect(cx - 40 * k, cy, 40 * k, 40 * k);
    g.lineStyle(4, 0x5b4636, 1);
    g.strokeRect(cx - 40 * k, cy - 40 * k, 80 * k, 80 * k);
  } else if (mode === 'blitz') {
    g.fillStyle(0xffd166, 1);
    g.lineStyle(4, 0x7a4a00, 1);
    g.beginPath();
    g.moveTo(cx + 10 * k, cy - 44 * k);
    g.lineTo(cx - 24 * k, cy + 4 * k);
    g.lineTo(cx - 2 * k, cy + 4 * k);
    g.lineTo(cx - 12 * k, cy + 44 * k);
    g.lineTo(cx + 26 * k, cy - 10 * k);
    g.lineTo(cx + 2 * k, cy - 10 * k);
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else if (mode === 'fog') {
    g.fillStyle(0x7b8499, 0.95);
    g.fillCircle(cx - 22 * k, cy + 8 * k, 24 * k);
    g.fillCircle(cx + 6 * k, cy - 6 * k, 30 * k);
    g.fillCircle(cx + 28 * k, cy + 10 * k, 22 * k);
    g.fillRect(cx - 22 * k, cy + 8 * k, 50 * k, 24 * k);
    g.fillStyle(0xaab2c4, 0.9);
    g.fillCircle(cx - 4 * k, cy - 16 * k, 18 * k);
    g.fillCircle(cx + 22 * k, cy - 6 * k, 14 * k);
  } else if (mode === 'duck') {
    g.lineStyle(4, 0x1b1b24, 1);
    g.fillStyle(0xffd23f, 1);
    g.fillEllipse(cx - 6 * k, cy + 12 * k, 70 * k, 46 * k);
    g.strokeEllipse(cx - 6 * k, cy + 12 * k, 70 * k, 46 * k);
    g.fillCircle(cx + 22 * k, cy - 18 * k, 20 * k);
    g.strokeCircle(cx + 22 * k, cy - 18 * k, 20 * k);
    g.fillStyle(0xff9a1f, 1);
    g.beginPath();
    g.moveTo(cx + 38 * k, cy - 22 * k);
    g.lineTo(cx + 56 * k, cy - 16 * k);
    g.lineTo(cx + 38 * k, cy - 8 * k);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.fillStyle(0x1b1b24, 1);
    g.fillCircle(cx + 28 * k, cy - 24 * k, 3 * k);
  }
}
function modeScene(s, add, mode, cx, cy, cs, mini) {
  const bob = (im) =>
    s.tweens.add({
      targets: im,
      y: '-=' + cs * 0.08,
      duration: Phaser.Math.Between(800, 1300),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: Phaser.Math.Between(0, 700),
    });
  const P = (side, type, dx, dy, size, fx) => {
    const key = side + '_' + type;
    const im = s.add
      .image(cx + dx * cs, cy + dy * cs, key)
      .setOrigin(0.5, 1)
      .setDisplaySize(cs * size, cs * size);
    if (fx === 'dark') im.setTintFill(0x1c2438).setAlpha(0.8);
    add(im);
    bob(im);
    return im;
  };
  const streak = (dx, dy, len) => {
    const r = s.add.rectangle(
      cx + dx * cs - (len * cs) / 2 - cs * 0.5,
      cy + dy * cs - cs * 0.35,
      len * cs,
      Math.max(2, cs * 0.07),
      0xffffff,
      0.6,
    );
    add(r);
    s.tweens.add({ targets: r, alpha: { from: 0.15, to: 0.7 }, duration: 260, yoyo: true, repeat: -1 });
  };
  const bolt = (dx, dy, k) => {
    const g = s.add.graphics();
    drawModeIcon(g, 'blitz', cx + dx * cs, cy + dy * cs, k);
    add(g);
  };
  const cloud = (dx, dy, w, h, al) => {
    const e = s.add.ellipse(cx + dx * cs, cy + dy * cs, w * cs, h * cs, 0xc9d1e0, al);
    add(e);
    s.tweens.add({
      targets: e,
      x: e.x + cs * 0.6,
      duration: Phaser.Math.Between(2200, 3400),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  };
  const sz = mini ? 1.8 : 1.0;
  if (mode === 'standard') {
    if (mini) {
      P('white', 'pawn', -1.7, 1.5, sz);
      P('white', 'queen', 0, 1.5, sz);
      P('black', 'knight', 1.7, 1.5, sz);
      return;
    }
    [
      [-4.5, 'rook'],
      [-3.5, 'knight'],
      [-2.5, 'bishop'],
      [-1.5, 'queen'],
      [1.5, 'bishop'],
      [2.5, 'knight'],
      [3.5, 'rook'],
    ].forEach((p) => {
      P('black', p[1], p[0], -1.5, sz);
      P('white', p[1], p[0], 2.5, sz);
    });
    [-4.5, -3, -1.5, 1.5, 3, 4.5].forEach((x) => {
      P('black', 'pawn', x, -0.5, sz);
      P('white', 'pawn', x, 1.5, sz);
    });
  } else if (mode === 'blitz') {
    if (mini) {
      P('white', 'knight', -1.2, 1.5, sz);
      streak(-1.2, 1.5, 1.3);
      P('white', 'camel', 1.2, 1.1, sz);
      streak(1.2, 1.1, 1.3);
      bolt(0, -0.6, 0.55);
      return;
    }
    P('white', 'knight', -3, 1.5, sz);
    streak(-3, 1.5, 2);
    P('white', 'camel', -0.6, 0.5, sz);
    streak(-0.6, 0.5, 2.2);
    P('white', 'checker', 2.4, 1.5, sz);
    streak(2.4, 1.5, 1.8);
    P('black', 'rook', 3.6, -0.5, sz);
    streak(3.6, -0.5, 2);
    P('black', 'damka', -2.6, -1.5, sz);
    streak(-2.6, -1.5, 1.8);
    P('black', 'pawn', 1.4, -0.5, sz);
    streak(1.4, -0.5, 1.4);
    bolt(-5, -0.6, 0.7);
    bolt(5, 1.3, 0.7);
  } else if (mode === 'fog') {
    if (mini) {
      P('black', 'rook', -1.4, 1.3, sz, 'dark');
      P('white', 'bishop', 1.2, 1.6, sz);
      cloud(-0.6, 0.6, 3.4, 1.5, 0.55);
      cloud(1, 0.3, 3, 1.4, 0.5);
      return;
    }
    [
      [-4.5, -1.5, 'rook'],
      [-3, -0.5, 'knight'],
      [-1.8, -1.5, 'bishop'],
      [2, -0.5, 'queen'],
      [3.5, -1.5, 'pawn'],
      [4.7, -0.5, 'pawn'],
    ].forEach((p) => P('black', p[2], p[0], p[1], sz, 'dark'));
    [
      [-4.5, 1.5, 'pawn'],
      [-3.2, 2.5, 'knight'],
      [-1.8, 2.5, 'queen'],
      [2, 2.5, 'rook'],
      [3.5, 1.5, 'bishop'],
      [4.8, 2.5, 'pawn'],
    ].forEach((p) => P('white', p[2], p[0], p[1], sz));
    for (let i = 0; i < 7; i++) cloud(-4.8 + i * 1.6, -1.2 + (i % 2) * 0.9, 3.2, 1.3, 0.5);
  } else {
    const dk = s.add
      .image(cx + (mini ? 0.2 : 0) * cs, cy + (mini ? 1.5 : 0.9) * cs, 'neutral_duck')
      .setOrigin(0.5, 1)
      .setDisplaySize(cs * (mini ? 2.8 : 3.4), cs * (mini ? 2.8 : 3.4));
    add(dk);
    bob(dk);
    if (mini) {
      P('white', 'pawn', -1.9, 1.5, 1.3);
      return;
    }
    [
      [-4.3, 1.5, 'white', 'pawn'],
      [-3, 2.5, 'white', 'knight'],
      [3.5, 1.5, 'white', 'rook'],
      [4.6, 2.5, 'white', 'pawn'],
      [-4.2, -0.5, 'black', 'bishop'],
      [3.8, -1.5, 'black', 'queen'],
      [-2.5, -1.5, 'black', 'pawn'],
    ].forEach((p) => P(p[2], p[3], p[0], p[1], sz));
  }
}
function drawCrate(g, cx, cy, s) {
  g.clear();
  g.fillStyle(0x8b5e3c, 1);
  g.fillRoundedRect(cx - 60 * s, cy - 45 * s, 120 * s, 90 * s, 8 * s);
  g.lineStyle(5 * s, 0x4a2f1a, 1);
  g.strokeRoundedRect(cx - 60 * s, cy - 45 * s, 120 * s, 90 * s, 8 * s);
  g.lineStyle(4 * s, 0x4a2f1a, 1);
  g.beginPath();
  g.moveTo(cx - 60 * s, cy - 15 * s);
  g.lineTo(cx + 60 * s, cy - 15 * s);
  g.moveTo(cx - 60 * s, cy + 15 * s);
  g.lineTo(cx + 60 * s, cy + 15 * s);
  g.strokePath();
  g.fillStyle(0xffd166, 1);
  g.fillRect(cx - 46 * s, cy - 45 * s, 14 * s, 90 * s);
  g.fillRect(cx + 32 * s, cy - 45 * s, 14 * s, 90 * s);
  g.lineStyle(3 * s, 0x7a4a00, 1);
  g.strokeRect(cx - 46 * s, cy - 45 * s, 14 * s, 90 * s);
  g.strokeRect(cx + 32 * s, cy - 45 * s, 14 * s, 90 * s);
  g.fillStyle(0xffd166, 1);
  g.fillCircle(cx, cy, 12 * s);
  g.lineStyle(3 * s, 0x7a4a00, 1);
  g.strokeCircle(cx, cy, 12 * s);
  g.fillStyle(0x4a2f1a, 1);
  g.fillCircle(cx, cy - 2 * s, 3.5 * s);
  g.fillRect(cx - 1.5 * s, cy - 2 * s, 3 * s, 8 * s);
}

function drawAvatar(x, id) {
  if (id === 'gotham') return drawGotham(x);
  if (id === 'magnus') return drawMagnus(x);
  if (id === 'mittens') return drawMittens(x);
  if (id === 'hikaru') return drawHikaru(x);
  if (id === 'martin') return drawMartin(x);
  if (id === 'engine32') return drawEngine32(x);

  const S = 256,
    OUT = 'rgba(24,18,32,.62)';
  x.lineJoin = 'round';
  x.lineCap = 'round';
  const hex = (c) => {
    if (typeof c !== 'string' || c[0] !== '#') return null;
    let h = c.slice(1);
    if (h.length === 3)
      h = h
        .split('')
        .map((q) => q + q)
        .join('');
    if (h.length !== 6) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  const shade = (c, k) => {
    const r = hex(c);
    if (!r) return c;
    if (k > 0 && (r[0] + r[1] + r[2]) / 3 < 90) k *= 0.45;
    const f = k > 0 ? (v2) => Math.round(v2 + (255 - v2) * k) : (v2) => Math.round(v2 * (1 + k));
    return 'rgb(' + r.map(f).join(',') + ')';
  };
  const lw2 = (lw) => (lw === 0 ? 0 : Math.max(1.6, (lw || 5) * 0.38));
  const PATH = (fn, f, lw) => {
    x.beginPath();
    fn();
    if (hex(f)) {
      const g = x.createLinearGradient(S * 0.2, S * 0.05, S * 0.8, S * 0.98);
      g.addColorStop(0, shade(f, 0.2));
      g.addColorStop(0.55, f);
      g.addColorStop(1, shade(f, -0.24));
      x.fillStyle = g;
    } else x.fillStyle = f;
    x.fill();
    const w = lw2(lw);
    if (w > 0) {
      x.lineWidth = w;
      x.strokeStyle = OUT;
      x.stroke();
    }
  };
  const E = (cx, cy, rx, ry, f, lw, rot) => {
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2);
    if (hex(f) && Math.min(rx, ry) >= 6) {
      const g = x.createRadialGradient(
        cx - rx * 0.35,
        cy - ry * 0.45,
        Math.min(rx, ry) * 0.1,
        cx,
        cy,
        Math.max(rx, ry) * 1.05,
      );
      g.addColorStop(0, shade(f, 0.28));
      g.addColorStop(0.6, f);
      g.addColorStop(1, shade(f, -0.26));
      x.fillStyle = g;
    } else x.fillStyle = f;
    x.fill();
    const w = lw2(lw);
    if (w > 0) {
      x.lineWidth = w;
      x.strokeStyle = OUT;
      x.stroke();
    }
  };
  const LN = (pts, lw, col) => {
    x.beginPath();
    pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.lineWidth = Math.max(1.6, lw * 0.6);
    x.strokeStyle = col || OUT;
    x.stroke();
  };
  if (id === 'deepblue') {
    PATH(() => {
      x.roundRect(40, 170, 176, 96, 12);
    }, '#2a3a6a');
    for (let i = 0; i < 6; i++) {
      E(62 + i * 26, 196, 5, 5, i % 2 ? '#4adfff' : '#ff5a5a', 0);
    }
    x.fillStyle = '#14204a';
    for (let i = 0; i < 5; i++) x.fillRect(58, 214 + i * 8, 140, 3);
    PATH(() => {
      x.moveTo(112, 160);
      x.lineTo(144, 160);
      x.lineTo(148, 176);
      x.lineTo(108, 176);
      x.closePath();
    }, '#5a6a8a');
    LN(
      [
        [128, 40],
        [128, 14],
      ],
      5,
    );
    E(128, 12, 7, 7, '#ff5a5a', 3);
    PATH(() => {
      x.roundRect(40, 38, 176, 128, 18);
    }, '#aab8d6');
    E(48, 102, 6, 6, '#6a7a9a', 2);
    E(208, 102, 6, 6, '#6a7a9a', 2);
    PATH(() => {
      x.roundRect(56, 52, 144, 100, 10);
    }, '#06122c');
    x.shadowColor = '#4adfff';
    x.shadowBlur = 14;
    x.fillStyle = '#4adfff';
    x.fillRect(80, 76, 36, 24);
    x.fillRect(140, 76, 36, 24);
    x.fillStyle = '#bff4ff';
    x.fillRect(88, 82, 12, 10);
    x.fillRect(148, 82, 12, 10);
    x.fillStyle = '#4adfff';
    [10, 22, 34, 18, 28, 14, 26, 20, 32].forEach((h, i) => x.fillRect(80 + i * 11, 142 - h, 7, h));
    x.shadowBlur = 0;
    x.strokeStyle = 'rgba(0,0,0,.35)';
    x.lineWidth = 1;
    for (let y = 56; y < 150; y += 4) {
      x.beginPath();
      x.moveTo(58, y);
      x.lineTo(198, y);
      x.stroke();
    }
  }

  x.save();
  x.globalCompositeOperation = 'source-atop';
  const hl = x.createLinearGradient(0, 0, S, S);
  hl.addColorStop(0, 'rgba(255,255,255,.16)');
  hl.addColorStop(0.5, 'rgba(255,255,255,0)');
  hl.addColorStop(1, 'rgba(0,0,0,.2)');
  x.fillStyle = hl;
  x.fillRect(0, 0, S, S);
  const vg = x.createRadialGradient(S / 2, S * 0.46, S * 0.3, S / 2, S / 2, S * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.42)');
  x.fillStyle = vg;
  x.fillRect(0, 0, S, S);
  x.restore();
}

export function prepareArt(scene, challengers) {
  ['white', 'black'].forEach((side) => {
    const w = side === 'white',
      fill = w ? '#ffffff' : '#0d0d0d',
      line = w ? '#0d0d0d' : '#ffffff';
    [
      'pawn',
      'peasant',
      'soldier',
      'knight',
      'camel',
      'bishop',
      'rook',
      'queen',
      'lady',
      'king',
      'reserve',
      'stonegen',
      'wizard',
      'clone',
      'archer',
      'wall',
      'jumper',
      'checker',
      'damka',
      'angel',
      'sergeant',
      'mage',
      'freeze',
      'jumppot',
      'samurai',
      'buffalo',
      'fire',
      'cannon',
      'tree',
      'amazon',
      'dknight',
      'archerstone',
      'chancellor',
      'archbishop',
      'alfil',
      'grasshopper',
      'dragonbishop',
      'dabbaba',
      'alibaba',
      'ferz',
      'weasel',
      'berolina',
      'torpedo',
    ].forEach((type) => {
      const dm =
        type === 'wall' ? [360, 180] : type === 'archer' || type === 'archerstone' ? [180, 300] : [180, 180];
      scene.textures.addCanvas(
        side + '_' + type,
        makeCanvas(dm[0], dm[1], (x) => drawPiece(x, type, fill, line)),
      );
    });
    scene.textures.addCanvas(
      'turret_head_' + side,
      makeCanvas(200, 120, (x) => drawTurretHead(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_sword_' + side,
      makeCanvas(70, 240, (x) => drawSword(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_staff_' + side,
      makeCanvas(52, 232, (x) => drawStaff(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_stick_' + side,
      makeCanvas(40, 180, (x) => drawStick(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_saber_' + side,
      makeCanvas(84, 230, (x) => drawSaber(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_katana_' + side,
      makeCanvas(60, 252, (x) => drawKatana(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_bow_' + side,
      makeCanvas(70, 200, (x) => drawBow(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_knife_' + side,
      makeCanvas(40, 132, (x) => drawKnife(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_spear_' + side,
      makeCanvas(280, 56, (x) => drawSpear(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_rifle_' + side,
      makeCanvas(300, 76, (x) => drawRifle(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_machinegun_' + side,
      makeCanvas(300, 76, (x) => drawMachineGun(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_pistol_' + side,
      makeCanvas(130, 64, (x) => drawPistol(x, fill, line)),
    );
    scene.textures.addCanvas(
      'w_shotgun_' + side,
      makeCanvas(300, 84, (x) => drawShotgun(x, fill, line)),
    );
  });
  challengers.forEach((ch) => {
    scene.textures.addCanvas(
      'av_' + ch.id,
      makeCanvas(512, 512, (x) => {
        x.scale(2, 2);
        drawAvatar(x, ch.id);
      }),
    );
  });
  scene.textures.addCanvas(
    'neutral_duck',
    makeCanvas(240, 240, (x) => drawPiece(x, 'duck', '#ffffff', '#0d0d0d')),
  );
  scene.textures.addCanvas(
    'chk',
    makeCanvas(128, 128, (x) => {
      x.fillStyle = '#161c2c';
      x.fillRect(0, 0, 128, 128);
      x.fillStyle = '#1f2840';
      x.fillRect(0, 0, 64, 64);
      x.fillRect(64, 64, 64, 64);
    }),
  );
}
export { modeScene, drawCrate };
