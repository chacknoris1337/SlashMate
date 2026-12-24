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

function drawNewPiece(x, type, fill, line) {
  x.fillStyle = fill;
  x.strokeStyle = line;
  x.lineWidth = 6;
  x.lineJoin = 'round';
  x.lineCap = 'round';
  const fs = () => { x.fillStyle = fill; x.strokeStyle = line; x.fill(); x.stroke(); };
  const path = (draw, width = 6) => {
    x.beginPath(); draw(); x.closePath(); x.lineWidth = width; fs();
  };
  const stroke = (draw, width = 5) => {
    x.beginPath(); draw(); x.lineWidth = width; x.strokeStyle = line; x.stroke();
  };
  const base = () => {
    x.beginPath(); x.roundRect(54, 140, 72, 13, 6); fs();
    x.beginPath(); x.moveTo(38,174); x.quadraticCurveTo(38,154,56,154); x.lineTo(124,154); x.quadraticCurveTo(142,154,142,174); x.closePath(); fs();
  };
  const body = () => path(() => {
    x.moveTo(63,140); x.quadraticCurveTo(70,119,74,91); x.quadraticCurveTo(75,78,90,78);
    x.quadraticCurveTo(105,78,106,91); x.quadraticCurveTo(110,119,117,140);
  });
  const head = (cy = 57, r = 21) => {
    x.beginPath(); x.arc(90,cy,r,0,Math.PI*2); fs();
  };
  const pawn = () => { body(); x.beginPath(); x.roundRect(68,76,44,11,5); fs(); head(); base(); };
  const bishopCap = () => path(() => {
    x.moveTo(69,79); x.quadraticCurveTo(70,51,78,36); x.lineTo(90,17); x.lineTo(102,36);
    x.quadraticCurveTo(110,52,111,79); x.quadraticCurveTo(90,86,69,79);
  });
  const crown = (y = 48) => path(() => {
    x.moveTo(66,y+11); x.lineTo(61,y-11); x.lineTo(77,y); x.lineTo(90,y-25);
    x.lineTo(103,y); x.lineTo(119,y-11); x.lineTo(114,y+11);
  });

  if (type === 'general') {
    // Crowned horse head and arched neck, distinct from the ordinary knight.
    path(() => {
      x.moveTo(53, 150); x.quadraticCurveTo(53, 117, 65, 96); x.lineTo(84, 81);
      x.quadraticCurveTo(71, 62, 73, 39); x.lineTo(60, 17); x.lineTo(88, 32);
      x.quadraticCurveTo(105, 23, 119, 35); x.lineTo(147, 29); x.lineTo(130, 51);
      x.quadraticCurveTo(139, 66, 133, 82); x.lineTo(118, 91); x.quadraticCurveTo(122, 120, 137, 150);
      x.closePath();
    });
    stroke(() => { x.moveTo(115, 60); x.lineTo(128, 59); }, 5);
    crown(28); base();
  } else if (type === 'emperor') {
    path(() => {
      x.moveTo(61, 141); x.quadraticCurveTo(72, 111, 73, 88); x.lineTo(76, 69);
      x.quadraticCurveTo(90, 56, 104, 69); x.lineTo(108, 88); x.quadraticCurveTo(108, 112, 120, 141);
      x.closePath();
    });
    head(54, 18);
    x.beginPath(); x.roundRect(60, 25, 60, 11, 4); fs();
    path(() => { x.moveTo(68, 28); x.lineTo(73, 8); x.lineTo(107, 8); x.lineTo(114, 28); x.closePath(); });
    stroke(() => { x.moveTo(77, 57); x.lineTo(103, 57); }, 4);
    base();
  } else if (type === 'dragonking') {
    body(); head(55, 20);
    crown(36);
    path(() => { x.moveTo(106, 56); x.lineTo(145, 68); x.lineTo(126, 80); x.lineTo(105, 74); });
    x.beginPath(); x.roundRect(131, 62, 28, 9, 4); fs();
    x.fillStyle = fill;
    x.beginPath(); x.arc(160, 66, 7, 0, Math.PI * 2); x.fill();
    base();
  } else if (type === 'imperialGuard') {
    path(() => { x.moveTo(60, 142); x.lineTo(66, 92); x.lineTo(73, 78); x.lineTo(107, 78); x.lineTo(115, 92); x.lineTo(120, 142); x.closePath(); });
    x.beginPath(); x.arc(90, 56, 22, Math.PI, 0); fs();
    x.beginPath(); x.roundRect(65, 49, 50, 12, 5); fs();
    stroke(() => { x.moveTo(70, 97); x.lineTo(110, 127); x.moveTo(110, 97); x.lineTo(70, 127); }, 6);
    base();
  } else if (type === 'chancellor') {
    body(); head(55,19);
    crown(42);
    base();
  } else if (type === 'archbishop') {
    body(); bishopCap();
    base();
  } else if (type === 'alfil') {
    // Elephant-shaped Alfil: round ears, paired eyes and a curled trunk, matching the reference.
    x.beginPath();
    x.moveTo(42, 88); x.lineTo(50, 85); x.lineTo(62, 87); x.lineTo(69, 104);
    x.lineTo(111, 104); x.lineTo(118, 87); x.lineTo(130, 85); x.lineTo(138, 88);
    x.lineTo(150, 146); x.lineTo(30, 146); x.closePath(); fs();
    x.beginPath(); x.moveTo(20, 174); x.lineTo(20, 161); x.quadraticCurveTo(20, 148, 35, 148);
    x.lineTo(145, 148); x.quadraticCurveTo(160, 148, 160, 161); x.lineTo(160, 174); x.closePath(); fs();
    x.beginPath(); x.ellipse(46, 53, 27, 33, -0.08, 0, Math.PI * 2); fs();
    x.beginPath(); x.ellipse(134, 53, 27, 33, 0.08, 0, Math.PI * 2); fs();
    x.beginPath(); x.ellipse(90, 48, 36, 34, 0, 0, Math.PI * 2); fs();
    x.fillStyle = line;
    x.beginPath(); x.arc(77, 43, 4, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(103, 43, 4, 0, Math.PI * 2); x.fill();
    x.fillStyle = fill;
    path(() => { x.moveTo(66, 70); x.lineTo(56, 91); x.quadraticCurveTo(67, 90, 75, 79); });
    path(() => { x.moveTo(114, 70); x.lineTo(124, 91); x.quadraticCurveTo(113, 90, 105, 79); });
    path(() => {
      x.moveTo(81, 48); x.lineTo(99, 48); x.lineTo(99, 86);
      x.quadraticCurveTo(99, 99, 112, 105); x.quadraticCurveTo(126, 111, 121, 123);
      x.quadraticCurveTo(116, 135, 104, 127); x.quadraticCurveTo(91, 120, 91, 105);
      x.lineTo(91, 76); x.lineTo(81, 76);
    });
  } else if (type === 'ferz') {
    // Three-point crown, round head, crossed chest and broad stepped foot from the reference.
    x.beginPath(); x.moveTo(48, 89); x.lineTo(132, 89); x.lineTo(149, 148); x.lineTo(31, 148); x.closePath(); fs();
    x.beginPath(); x.moveTo(6, 174); x.lineTo(6, 162); x.quadraticCurveTo(6, 148, 22, 148);
    x.lineTo(158, 148); x.quadraticCurveTo(174, 148, 174, 162); x.lineTo(174, 174); x.closePath(); fs();
    x.lineWidth = 8;
    x.beginPath(); x.moveTo(68, 108); x.lineTo(112, 137); x.moveTo(112, 108); x.lineTo(68, 137); x.stroke();
    x.lineWidth = 6;
    x.beginPath(); x.moveTo(60, 41); x.lineTo(120, 41); x.lineTo(117, 57);
    x.quadraticCurveTo(112, 71, 90, 73); x.quadraticCurveTo(68, 71, 63, 57); x.closePath(); fs();
    x.beginPath(); x.moveTo(44, 39); x.lineTo(37, 12); x.lineTo(61, 30); x.lineTo(78, 4);
    x.lineTo(91, 30); x.lineTo(119, 10); x.lineTo(114, 40); x.closePath(); fs();
    x.beginPath(); x.roundRect(43, 75, 94, 20, 9); fs();
  } else if (type === 'weasel') {
    // Beret, short head, plus-marked tunic and wide pedestal, following the supplied icon.
    x.beginPath(); x.moveTo(58, 88); x.lineTo(122, 88); x.lineTo(143, 148); x.lineTo(37, 148); x.closePath(); fs();
    x.beginPath(); x.moveTo(8, 174); x.lineTo(8, 162); x.quadraticCurveTo(8, 148, 24, 148);
    x.lineTo(156, 148); x.quadraticCurveTo(172, 148, 172, 162); x.lineTo(172, 174); x.closePath(); fs();
    x.lineWidth = 8;
    x.beginPath(); x.moveTo(90, 101); x.lineTo(90, 130); x.moveTo(75, 115); x.lineTo(105, 115); x.stroke();
    x.lineWidth = 6;
    x.beginPath(); x.moveTo(72, 47); x.lineTo(108, 47); x.lineTo(109, 66);
    x.quadraticCurveTo(108, 78, 90, 80); x.quadraticCurveTo(72, 78, 71, 66); x.closePath(); fs();
    x.beginPath(); x.roundRect(47, 72, 86, 19, 9); fs();
    x.beginPath(); x.moveTo(56, 42); x.quadraticCurveTo(53, 17, 90, 13);
    x.quadraticCurveTo(127, 17, 124, 42); x.quadraticCurveTo(90, 54, 56, 42); x.closePath(); fs();
    x.beginPath(); x.arc(90, 13, 7, 0, Math.PI * 2); fs();
  } else if (type === 'grasshopper') {
    path(() => { x.moveTo(45,104); x.quadraticCurveTo(57,77,91,77); x.quadraticCurveTo(122,75,138,91); x.lineTo(156,93); x.lineTo(137,104); x.quadraticCurveTo(111,109,98,124); x.lineTo(64,130); });
    x.beginPath(); x.arc(51,90,17,0,Math.PI*2); fs();
    x.beginPath(); x.arc(48,87,3,0,Math.PI*2); x.fillStyle=line; x.fill();
    stroke(() => { x.moveTo(46,73); x.quadraticCurveTo(35,48,52,36); x.moveTo(56,73); x.quadraticCurveTo(60,51,75,45); }, 4);
    stroke(() => { x.moveTo(77,112); x.lineTo(67,141); x.lineTo(54,146); x.moveTo(92,113); x.lineTo(95,142); x.lineTo(111,146); x.moveTo(116,104); x.lineTo(135,129); x.lineTo(148,130); }, 5);
    base();
  } else if (type === 'dragonbishop') {
    body(); bishopCap();
    path(() => { x.moveTo(70,91); x.lineTo(34,59); x.lineTo(46,100); x.lineTo(27,93); x.lineTo(49,126); x.lineTo(77,116); });
    path(() => { x.moveTo(110,91); x.lineTo(146,59); x.lineTo(134,100); x.lineTo(153,93); x.lineTo(131,126); x.lineTo(103,116); });
    path(() => { x.moveTo(95,42); x.lineTo(105,24); x.lineTo(125,32); x.lineTo(137,47); x.lineTo(126,59); x.lineTo(109,55); x.lineTo(102,67); });
    x.beginPath(); x.arc(124,42,3,0,Math.PI*2); x.fillStyle=line; x.fill();
    stroke(() => { x.moveTo(132,49); x.lineTo(147,53); }, 4);
    base();
  } else if (type === 'dabbaba') {
    path(() => { x.moveTo(55,139); x.lineTo(62,105); x.lineTo(69,94); x.lineTo(69,71); x.lineTo(111,71); x.lineTo(111,94); x.lineTo(118,105); x.lineTo(125,139); });
    path(() => { x.moveTo(74,71); x.lineTo(74,57); x.quadraticCurveTo(90,40,106,57); x.lineTo(106,71); });
    x.beginPath(); x.roundRect(100,60,54,10,4); fs();
    stroke(() => { x.moveTo(50,123); x.lineTo(130,123); }, 4);
    base();
  } else if (type === 'alibaba') {
    body(); head(58,19);
    path(() => { x.moveTo(67,52); x.quadraticCurveTo(69,20,90,19); x.quadraticCurveTo(111,20,113,52); x.lineTo(103,46); x.lineTo(90,39); x.lineTo(77,46); });
    base();
  } else if (type === 'berolina') {
    body();
    x.beginPath(); x.arc(90, 82, 33, 0, Math.PI * 2); fs();
    path(() => {
      x.moveTo(61, 22); x.lineTo(119, 22); x.lineTo(125, 45); x.lineTo(105, 60);
      x.lineTo(90, 52); x.lineTo(75, 60); x.lineTo(55, 45);
    });
    base();
  } else if (type === 'torpedo') {
    x.save(); x.translate(90,82); x.rotate(-.18);
    path(() => { x.moveTo(-18,55); x.lineTo(-16,-25); x.quadraticCurveTo(0,-52,16,-25); x.lineTo(18,55); });
    path(() => { x.moveTo(-16,18); x.lineTo(-39,47); x.lineTo(-16,42); });
    path(() => { x.moveTo(16,18); x.lineTo(39,47); x.lineTo(16,42); });
    stroke(() => { x.moveTo(0,-31); x.lineTo(0,37); }, 4);
    x.restore(); base();
  }
}
function drawPiece(x, type, fill, line) {
  if (['general', 'emperor', 'dragonking', 'imperialGuard', 'chancellor', 'archbishop', 'alfil', 'grasshopper', 'dragonbishop', 'dabbaba', 'alibaba', 'ferz', 'weasel', 'berolina', 'torpedo'].includes(type)) {
    drawNewPiece(x, type, fill, line);
    return;
  }
  x.fillStyle = fill;
  x.strokeStyle = line;
  x.lineWidth = 6;
  const fs = () => {
    x.fill();
    x.stroke();
  };
  const base = () => {
    x.beginPath();
    x.roundRect(54, 140, 72, 13, 6);
    fs();
    x.beginPath();
    x.moveTo(38, 174);
    x.quadraticCurveTo(38, 154, 56, 154);
    x.lineTo(124, 154);
    x.quadraticCurveTo(142, 154, 142, 174);
    x.closePath();
    fs();
  };
  const pawnBody = () => {
    x.beginPath();
    x.moveTo(76, 86);
    x.bezierCurveTo(73, 112, 64, 132, 52, 148);
    x.lineTo(128, 148);
    x.bezierCurveTo(116, 132, 107, 112, 104, 86);
    x.closePath(); fs();
  };
  if (type === 'pawn' || type === 'clone' || type === 'angel') {
    pawnBody();
    x.beginPath(); x.roundRect(64, 76, 52, 13, 6); fs();
    if (type === 'clone') { x.fillStyle = line; x.strokeStyle = fill; }
    x.beginPath(); x.arc(90, 52, 22, 0, Math.PI * 2); fs();
    if (type === 'clone') { x.fillStyle = fill; x.strokeStyle = line; }
    base();
    if (type === 'pawn') {
      // New Year wreath: a green ring with three red berries around the head.
      x.strokeStyle = '#2f7d3a';
      x.lineWidth = 5;
      x.beginPath();
      x.arc(90, 52, 26, 0, Math.PI * 2);
      x.stroke();
      x.fillStyle = '#d8342c';
      for (const [bx, by] of [[74, 34], [106, 36], [90, 78]]) {
        x.beginPath();
        x.arc(bx, by, 4, 0, Math.PI * 2);
        x.fill();
      }
      x.fillStyle = fill;
      x.strokeStyle = line;
      x.lineWidth = 6;
    }
  } else if (type === 'peasant') {
    pawnBody(); base();
    x.beginPath(); x.ellipse(90, 38, 36, 9, 0, 0, Math.PI * 2); fs();
    x.beginPath(); x.moveTo(70, 38); x.lineTo(90, 8); x.lineTo(110, 38); x.closePath(); fs();
  } else if (type === 'soldier') {
    pawnBody(); base();
    // A tall, flat-sided cap sits directly on a broad, squared brim.
    x.beginPath(); x.moveTo(68, 20); x.lineTo(112, 20); x.lineTo(112, 88); x.lineTo(68, 88); x.closePath(); fs();
    x.beginPath(); x.moveTo(44, 84); x.lineTo(136, 84); x.lineTo(136, 111); x.lineTo(44, 111); x.closePath(); fs();
  } else if (type === 'stonegen') {
    pawnBody(); base();
    // Dome, armored faceplate, and a projecting lower jaw read as one stone helm.
    x.beginPath(); x.moveTo(57, 66); x.arc(90, 66, 33, Math.PI, 0); x.lineTo(123, 82); x.lineTo(57, 82); x.closePath(); fs();
    x.beginPath(); x.moveTo(57, 69); x.lineTo(123, 69); x.lineTo(138, 97);
    x.lineTo(119, 120); x.lineTo(61, 120); x.lineTo(42, 97); x.closePath(); fs();
    x.beginPath(); x.moveTo(48, 97); x.lineTo(132, 97); x.stroke();
    x.beginPath(); x.moveTo(59, 121); x.lineTo(121, 121); x.lineTo(116, 132); x.lineTo(64, 132); x.closePath(); fs();
  } else if (type === 'sergeant') {
    pawnBody(); base();
    // Three upright crest blades frame a squared officer's cap.
    x.beginPath(); x.moveTo(64, 91); x.lineTo(44, 29); x.lineTo(72, 20); x.lineTo(89, 91); x.closePath(); fs();
    x.beginPath(); x.moveTo(75, 91); x.lineTo(75, 17); x.lineTo(105, 17); x.lineTo(105, 91); x.closePath(); fs();
    x.beginPath(); x.moveTo(91, 91); x.lineTo(108, 20); x.lineTo(136, 29); x.lineTo(116, 91); x.closePath(); fs();
    x.beginPath(); x.moveTo(43, 84); x.lineTo(137, 84); x.lineTo(137, 111); x.lineTo(43, 111); x.closePath(); fs();
  }
  if (type === 'angel') {
    x.beginPath();
    x.moveTo(64, 96);
    x.lineTo(14, 60);
    x.lineTo(24, 100);
    x.lineTo(8, 96);
    x.lineTo(30, 128);
    x.lineTo(18, 130);
    x.lineTo(46, 144);
    x.lineTo(66, 128);
    x.closePath();
    fs();
    x.beginPath();
    x.moveTo(116, 96);
    x.lineTo(166, 60);
    x.lineTo(156, 100);
    x.lineTo(172, 96);
    x.lineTo(150, 128);
    x.lineTo(162, 130);
    x.lineTo(134, 144);
    x.lineTo(114, 128);
    x.closePath();
    fs();
    x.lineWidth = 5;
    x.beginPath();
    x.ellipse(90, 16, 20, 6, 0, 0, Math.PI * 2);
    x.stroke();
    x.lineWidth = 6;
  }
  if (type === 'megaknight') {
    // The giant: the knight grown from its base, with plated armor seams.
    x.save();
    x.translate(90, 174);
    x.scale(1.14, 1.14);
    x.translate(-90, -174);
    drawPiece(x, 'knight', fill, line);
    x.strokeStyle = line;
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(99, 101);
    x.quadraticCurveTo(111, 110, 117, 127);
    x.stroke();
    x.beginPath();
    x.moveTo(93, 116);
    x.quadraticCurveTo(105, 125, 111, 141);
    x.stroke();
    x.restore();
  }
  if (type === 'knight' || type === 'jumper') {
    if (type === 'jumper') {
      x.beginPath();
      x.moveTo(113, 52); x.lineTo(148, 34); x.lineTo(132, 60); x.lineTo(160, 56);
      x.lineTo(135, 80); x.lineTo(158, 91); x.lineTo(128, 96); x.closePath();
      fs();
    }
    // Clear left-facing profile: one muzzle, one eye, and a single upright ear.
    x.beginPath();
    x.moveTo(49, 145);
    x.quadraticCurveTo(54, 119, 72, 103);
    x.quadraticCurveTo(85, 91, 82, 80);
    x.lineTo(58, 75);
    x.quadraticCurveTo(45, 73, 36, 66);
    x.lineTo(49, 59);
    x.quadraticCurveTo(57, 57, 61, 51);
    x.lineTo(65, 29);
    x.lineTo(77, 47);
    x.quadraticCurveTo(93, 41, 104, 51);
    x.quadraticCurveTo(116, 61, 109, 77);
    x.lineTo(98, 86);
    x.quadraticCurveTo(96, 99, 108, 112);
    x.quadraticCurveTo(126, 127, 133, 145);
    x.closePath();
    fs();
    x.fillStyle = line;
    x.beginPath(); x.arc(68, 57, 3.2, 0, Math.PI * 2); x.fill();
    x.fillStyle = fill;
    x.lineWidth = 3;
    x.beginPath(); x.moveTo(39, 67); x.quadraticCurveTo(48, 76, 61, 76); x.stroke();
    x.lineWidth = 6;
    if (type === 'jumper') {
      x.lineWidth = 3;
      x.beginPath(); x.moveTo(77, 96); x.quadraticCurveTo(92, 104, 106, 92); x.stroke();
      x.lineWidth = 6;
    }
    base();
  }
  if (type === 'camel') {
    x.beginPath();
    x.moveTo(46, 150);
    x.bezierCurveTo(38, 120, 44, 98, 56, 88);
    x.bezierCurveTo(56, 62, 80, 60, 84, 84);
    x.bezierCurveTo(88, 60, 108, 60, 112, 86);
    x.bezierCurveTo(118, 70, 120, 50, 122, 36);
    x.lineTo(148, 34);
    x.lineTo(150, 50);
    x.lineTo(132, 56);
    x.bezierCurveTo(134, 80, 136, 110, 134, 150);
    x.closePath();
    fs();
    x.fillStyle = line;
    x.beginPath();
    x.arc(132, 42, 4, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = fill;
    base();
  }
  if (type === 'bishop' || type === 'wizard' || type === 'mage') {
    x.beginPath();
    x.moveTo(61, 140);
    x.quadraticCurveTo(68, 116, 73, 92);
    x.lineTo(70, 78);
    x.quadraticCurveTo(90, 72, 110, 78);
    x.lineTo(107, 92);
    x.quadraticCurveTo(112, 116, 119, 140);
    x.closePath();
    fs();
    x.beginPath(); x.roundRect(63, 72, 54, 12, 5); fs();
    x.beginPath();
    x.moveTo(90, 8);
    x.bezierCurveTo(75, 29, 65, 43, 65, 56);
    x.bezierCurveTo(65, 72, 77, 79, 90, 79);
    x.bezierCurveTo(103, 79, 115, 72, 115, 56);
    x.bezierCurveTo(115, 43, 105, 29, 90, 8);
    x.closePath();
    fs();
    if (type === 'bishop') {
      x.beginPath(); x.moveTo(94, 30); x.bezierCurveTo(101, 41, 102, 51, 96, 59); x.stroke();
    } else if (type === 'wizard') {
      x.beginPath(); x.ellipse(90, 55, 25, 7, 0, 0, Math.PI * 2); fs();
      x.beginPath(); x.arc(90, 42, 4, 0, Math.PI * 2); fs();
    } else {
      x.beginPath(); x.arc(90, 10, 6, 0, Math.PI * 2); fs();
      x.beginPath(); x.moveTo(76, 48); x.quadraticCurveTo(90, 57, 104, 48); x.stroke();
    }
    base();
  }
  if (type === 'rook') {
    x.beginPath();
    x.moveTo(66, 140); x.lineTo(75, 73); x.lineTo(105, 73); x.lineTo(114, 140); x.closePath(); fs();
    x.beginPath(); x.roundRect(60, 66, 60, 12, 4); fs();
    x.beginPath();
    x.moveTo(62, 67); x.lineTo(62, 32);
    x.lineTo(73, 32); x.lineTo(73, 45);
    x.lineTo(83, 45); x.lineTo(83, 32);
    x.lineTo(97, 32); x.lineTo(97, 45);
    x.lineTo(107, 45); x.lineTo(107, 32);
    x.lineTo(118, 32); x.lineTo(118, 67); x.closePath(); fs();
    x.beginPath(); x.moveTo(73, 94); x.lineTo(107, 94); x.stroke();
    base();
    // New Year garland: two green swags with baubles and a star on the battlement.
    x.strokeStyle = '#2f7d3a';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(75, 96);
    x.quadraticCurveTo(90, 110, 105, 96);
    x.stroke();
    x.beginPath();
    x.moveTo(71, 122);
    x.quadraticCurveTo(90, 136, 109, 122);
    x.stroke();
    const bauble = (bx, by, col) => {
      x.fillStyle = col;
      x.beginPath();
      x.arc(bx, by, 4.5, 0, Math.PI * 2);
      x.fill();
    };
    bauble(82, 101, '#d8342c');
    bauble(90, 103, '#ffd166');
    bauble(98, 101, '#d8342c');
    bauble(81, 127, '#ffd166');
    bauble(90, 129, '#d8342c');
    bauble(99, 127, '#ffd166');
    x.fillStyle = '#ffd166';
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 4 : 9;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = 90 + Math.cos(a) * r, py = 22 + Math.sin(a) * r;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.closePath();
    x.fill();
    x.fillStyle = fill;
    x.strokeStyle = line;
    x.lineWidth = 6;
  }
  if (type === 'queen') {
    x.beginPath();
    x.moveTo(71, 83); x.lineTo(109, 83);
    x.quadraticCurveTo(114, 111, 126, 143);
    x.lineTo(54, 143);
    x.quadraticCurveTo(66, 111, 71, 83);
    x.closePath(); fs();
    x.beginPath(); x.roundRect(62, 77, 56, 12, 5); fs();
    x.beginPath();
    x.moveTo(64, 77); x.lineTo(47, 36); x.lineTo(68, 54); x.lineTo(72, 28);
    x.lineTo(83, 53); x.lineTo(90, 20); x.lineTo(98, 53); x.lineTo(108, 28);
    x.lineTo(112, 54); x.lineTo(133, 36); x.lineTo(116, 77); x.closePath(); fs();
    [[47,34],[72,25],[90,17],[108,25],[133,34]].forEach(([cx,cy]) => {
      x.beginPath(); x.arc(cx,cy,5.5,0,Math.PI*2); fs();
    });
    base();
  }
  if (type === 'king') {
    x.beginPath();
    x.moveTo(72, 80); x.bezierCurveTo(66,106,60,128,52,148);
    x.lineTo(128,148); x.bezierCurveTo(120,128,114,106,108,80); x.closePath(); fs();
    x.beginPath(); x.roundRect(62,76,56,13,6); fs();
    x.beginPath(); x.moveTo(64,78); x.bezierCurveTo(56,36,124,36,116,78); x.closePath(); fs();
    x.beginPath(); x.roundRect(83,4,14,40,3); fs();
    x.beginPath(); x.roundRect(72,15,36,13,3); fs();
    base();
  }
  if (type === 'checker' || type === 'damka') {
    x.beginPath();
    x.ellipse(90, 128, 54, 24, 0, 0, Math.PI * 2);
    fs();
    x.fillRect(36, 100, 108, 28);
    x.beginPath();
    x.moveTo(36, 100);
    x.lineTo(36, 128);
    x.moveTo(144, 100);
    x.lineTo(144, 128);
    x.stroke();
    x.beginPath();
    x.ellipse(90, 100, 54, 24, 0, 0, Math.PI * 2);
    fs();
    x.lineWidth = 4;
    x.beginPath();
    x.ellipse(90, 100, 36, 14, 0, 0, Math.PI * 2);
    x.stroke();
    x.lineWidth = 6;
    if (type === 'damka') {
      x.beginPath();
      x.moveTo(60, 96);
      x.lineTo(60, 56);
      x.lineTo(76, 78);
      x.lineTo(90, 46);
      x.lineTo(104, 78);
      x.lineTo(120, 56);
      x.lineTo(120, 96);
      x.closePath();
      fs();
    }
  }
  if (type === 'freeze' || type === 'jumppot' || type === 'fire') {
    const col = type === 'freeze' ? '#4aa8ff' : type === 'fire' ? '#ff4a3a' : '#4cd964';
    x.lineWidth = 6;
    x.strokeStyle = '#0d1a2b';
    x.beginPath();
    x.arc(90, 118, 50, 0, Math.PI * 2);
    x.fillStyle = col;
    x.fill();
    x.stroke();
    x.beginPath();
    x.roundRect(76, 38, 28, 44, 5);
    x.fillStyle = '#e8f4ff';
    x.fill();
    x.stroke();
    x.beginPath();
    x.roundRect(72, 24, 36, 18, 5);
    x.fillStyle = '#b88a54';
    x.fill();
    x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)';
    x.beginPath();
    x.ellipse(68, 104, 8, 18, -0.4, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#ffffff';
    x.lineWidth = 6;
    x.beginPath();
    if (type === 'freeze') {
      for (let a = 0; a < 3; a++) {
        const an = (a * Math.PI) / 3;
        x.moveTo(95 - Math.cos(an) * 22, 126 - Math.sin(an) * 22);
        x.lineTo(95 + Math.cos(an) * 22, 126 + Math.sin(an) * 22);
      }
    } else if (type === 'fire') {
      x.moveTo(95, 148);
      x.bezierCurveTo(70, 134, 72, 108, 90, 90);
      x.bezierCurveTo(88, 106, 98, 108, 102, 94);
      x.bezierCurveTo(118, 112, 122, 134, 95, 148);
      x.closePath();
      x.fillStyle = '#d9a0ff';
      x.fill();
    } else {
      x.moveTo(95, 146);
      x.lineTo(95, 106);
      x.moveTo(78, 122);
      x.lineTo(95, 104);
      x.lineTo(112, 122);
    }
    x.stroke();
  }
  if (type === 'archer') {
    x.beginPath();
    x.moveTo(30, 298);
    x.lineTo(46, 298);
    x.lineTo(68, 160);
    x.lineTo(52, 160);
    x.closePath();
    fs();
    x.beginPath();
    x.moveTo(150, 298);
    x.lineTo(134, 298);
    x.lineTo(112, 160);
    x.lineTo(128, 160);
    x.closePath();
    fs();
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(40, 290);
    x.lineTo(124, 172);
    x.moveTo(140, 290);
    x.lineTo(56, 172);
    x.moveTo(37, 240);
    x.lineTo(143, 240);
    x.stroke();
    x.lineWidth = 6;
    x.beginPath();
    x.roundRect(34, 150, 112, 14, 3);
    fs();
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(70, 150);
    x.lineTo(70, 164);
    x.moveTo(110, 150);
    x.lineTo(110, 164);
    x.stroke();
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(68, 144);
    x.lineTo(112, 144);
    x.lineTo(103, 88);
    x.lineTo(77, 88);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(66, 138, 48, 10, 5);
    fs();
    x.lineWidth = 11;
    x.strokeStyle = line;
    x.beginPath();
    x.arc(84, 52, 34, -1.3, 1.3, false);
    x.stroke();
    x.lineWidth = 5;
    x.strokeStyle = fill;
    x.beginPath();
    x.arc(84, 52, 34, -1.3, 1.3, false);
    x.stroke();
    x.lineWidth = 3;
    x.strokeStyle = line;
    x.beginPath();
    x.moveTo(93, 19);
    x.lineTo(93, 86);
    x.stroke();
    x.lineWidth = 6;
    x.strokeStyle = line;
    x.beginPath();
    x.roundRect(42, 116, 96, 34, 3);
    fs();
    x.lineWidth = 3;
    x.beginPath();
    [58, 74, 90, 106, 122].forEach((px) => {
      x.moveTo(px, 116);
      x.lineTo(px, 150);
    });
    x.stroke();
    x.lineWidth = 6;
  }
  if (type === 'wall') {
    [
      [14, 30, 90, 46],
      [108, 30, 84, 46],
      [196, 30, 70, 46],
      [270, 30, 76, 46],
      [14, 80, 60, 46],
      [78, 80, 100, 46],
      [182, 80, 80, 46],
      [266, 80, 80, 46],
      [14, 130, 100, 44],
      [118, 130, 70, 44],
      [192, 130, 90, 44],
      [286, 130, 60, 44],
    ].forEach((r) => {
      x.beginPath();
      x.roundRect(r[0], r[1], r[2], r[3], 10);
      fs();
    });
  }
  if (type === 'duck') {
    x.lineWidth = 7;
    x.beginPath();
    x.roundRect(36, 204, 168, 16, 6);
    fs();
    x.beginPath();
    x.roundRect(24, 218, 192, 18, 8);
    fs();
    x.beginPath();
    x.moveTo(34, 150);
    x.lineTo(8, 118);
    x.lineTo(56, 128);
    x.closePath();
    fs();
    x.beginPath();
    x.ellipse(116, 158, 84, 56, 0, 0, Math.PI * 2);
    fs();
    x.beginPath();
    x.ellipse(104, 160, 46, 30, 0.2, 0, Math.PI * 2);
    x.fillStyle = '#ffc21f';
    x.fill();
    x.stroke();
    x.fillStyle = fill;
    x.beginPath();
    x.ellipse(170, 86, 34, 46, -0.3, 0, Math.PI * 2);
    fs();
    x.beginPath();
    x.arc(176, 56, 40, 0, Math.PI * 2);
    fs();
    x.beginPath();
    x.moveTo(204, 60);
    x.lineTo(238, 70);
    x.lineTo(206, 86);
    x.closePath();
    x.fillStyle = '#ff9a1f';
    x.fill();
    x.stroke();
    x.fillStyle = fill;
    x.beginPath();
    x.arc(186, 48, 6, 0, Math.PI * 2);
    x.fillStyle = '#1b1b24';
    x.fill();
  }
  if (type === 'samurai') {
    x.beginPath();
    x.moveTo(70, 86);
    x.bezierCurveTo(60, 112, 50, 132, 40, 150);
    x.lineTo(140, 150);
    x.bezierCurveTo(130, 132, 120, 112, 110, 86);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(60, 76, 60, 14, 6);
    fs();
    x.beginPath();
    x.roundRect(42, 80, 28, 24, 6);
    fs();
    x.beginPath();
    x.roundRect(110, 80, 28, 24, 6);
    fs();
    x.beginPath();
    x.arc(90, 54, 19, 0, Math.PI * 2);
    fs();
    x.beginPath();
    x.arc(90, 48, 27, Math.PI, 0);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(56, 46, 68, 9, 4);
    fs();
    x.beginPath();
    x.moveTo(90, 26);
    x.quadraticCurveTo(70, 4, 52, 14);
    x.quadraticCurveTo(76, 16, 86, 34);
    x.closePath();
    fs();
    x.beginPath();
    x.moveTo(90, 26);
    x.quadraticCurveTo(110, 4, 128, 14);
    x.quadraticCurveTo(104, 16, 94, 34);
    x.closePath();
    fs();
    x.fillStyle = line;
    x.beginPath();
    x.roundRect(76, 58, 28, 10, 4);
    x.fill();
    x.fillStyle = fill;
    base();
  }
  if (type === 'buffalo') {
    x.beginPath();
    x.moveTo(34, 150);
    x.bezierCurveTo(24, 118, 32, 90, 54, 76);
    x.bezierCurveTo(66, 46, 104, 46, 118, 68);
    x.bezierCurveTo(132, 62, 152, 72, 154, 96);
    x.lineTo(162, 118);
    x.lineTo(146, 130);
    x.bezierCurveTo(140, 138, 136, 146, 134, 150);
    x.closePath();
    fs();
    x.beginPath();
    x.moveTo(130, 74);
    x.bezierCurveTo(124, 46, 146, 34, 164, 44);
    x.bezierCurveTo(150, 48, 144, 60, 144, 76);
    x.closePath();
    fs();
    x.beginPath();
    x.moveTo(112, 78);
    x.bezierCurveTo(110, 54, 92, 50, 84, 58);
    x.bezierCurveTo(98, 58, 102, 68, 102, 82);
    x.closePath();
    fs();
    x.fillStyle = line;
    x.beginPath();
    x.arc(140, 94, 4, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    x.arc(156, 114, 3, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = fill;
    base();
  }
  if (type === 'cannon') {
    x.save();
    x.translate(76, 98);
    x.rotate(-0.5);
    x.beginPath();
    x.roundRect(-14, -22, 100, 42, 16);
    fs();
    x.beginPath();
    x.roundRect(78, -28, 16, 54, 6);
    fs();
    x.beginPath();
    x.arc(-12, -1, 22, 0, Math.PI * 2);
    fs();
    x.restore();
    x.beginPath();
    x.roundRect(44, 110, 84, 22, 8);
    fs();
    x.beginPath();
    x.arc(88, 138, 30, 0, Math.PI * 2);
    fs();
    x.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const an = (i * Math.PI) / 4;
      x.beginPath();
      x.moveTo(88, 138);
      x.lineTo(88 + Math.cos(an) * 28, 138 + Math.sin(an) * 28);
      x.stroke();
    }
    x.lineWidth = 6;
    x.beginPath();
    x.arc(88, 138, 8, 0, Math.PI * 2);
    fs();
  }
  if (type === 'tree') {
    x.beginPath();
    x.moveTo(60, 152);
    x.bezierCurveTo(72, 130, 76, 112, 72, 92);
    x.lineTo(108, 92);
    x.bezierCurveTo(104, 112, 108, 130, 120, 152);
    x.closePath();
    fs();
    const br = (a, b, c, d, e, f) => {
      x.lineCap = 'round';
      x.strokeStyle = line;
      x.lineWidth = 11;
      x.beginPath();
      x.moveTo(a, b);
      x.quadraticCurveTo(c, d, e, f);
      x.stroke();
      x.strokeStyle = fill;
      x.lineWidth = 5;
      x.beginPath();
      x.moveTo(a, b);
      x.quadraticCurveTo(c, d, e, f);
      x.stroke();
    };
    br(80, 96, 56, 76, 34, 40);
    br(54, 74, 30, 70, 14, 54);
    br(52, 68, 50, 46, 56, 24);
    br(100, 96, 126, 76, 148, 40);
    br(126, 76, 152, 70, 168, 56);
    br(128, 72, 130, 46, 124, 22);
    br(90, 92, 88, 60, 90, 12);
    br(89, 48, 70, 34, 64, 14);
    br(89, 44, 110, 32, 116, 12);
    x.strokeStyle = line;
    x.lineWidth = 6;
    x.fillStyle = line;
    x.beginPath();
    x.ellipse(81, 112, 6, 8, 0, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    x.ellipse(99, 112, 6, 8, 0, 0, Math.PI * 2);
    x.fill();
    x.lineWidth = 5;
    x.beginPath();
    x.arc(90, 128, 10, 0.2, Math.PI - 0.2);
    x.stroke();
    // New Year baubles on the branches and a star on top.
    const bulb = (bx, by, col) => {
      x.fillStyle = col;
      x.beginPath();
      x.arc(bx, by, 5, 0, Math.PI * 2);
      x.fill();
    };
    bulb(56, 72, '#d8342c');
    bulb(125, 72, '#ffd166');
    bulb(32, 67, '#ffd166');
    bulb(150, 68, '#d8342c');
    bulb(73, 32, '#d8342c');
    bulb(106, 30, '#ffd166');
    x.fillStyle = '#ffd166';
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 4.5 : 10;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = 90 + Math.cos(a) * r, py = 12 + Math.sin(a) * r;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.closePath();
    x.fill();
    x.fillStyle = fill;
    x.lineWidth = 6;
  }
  if (type === 'amazon') {
    x.beginPath();
    x.moveTo(72, 80);
    x.bezierCurveTo(64, 106, 56, 128, 46, 148);
    x.lineTo(134, 148);
    x.bezierCurveTo(124, 128, 116, 106, 108, 80);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(60, 74, 60, 13, 6);
    fs();
    x.beginPath();
    x.moveTo(62, 80);
    x.lineTo(36, 62);
    x.lineTo(48, 94);
    x.closePath();
    fs();
    x.beginPath();
    x.moveTo(118, 80);
    x.lineTo(144, 62);
    x.lineTo(132, 94);
    x.closePath();
    fs();
    x.beginPath();
    x.arc(90, 52, 22, 0, Math.PI * 2);
    fs();
    x.beginPath();
    x.roundRect(66, 36, 48, 9, 4);
    fs();
    x.beginPath();
    x.moveTo(102, 38);
    x.quadraticCurveTo(116, 18, 142, 15);
    x.quadraticCurveTo(130, 28, 116, 42);
    x.closePath();
    fs();
    x.beginPath();
    x.moveTo(94, 36);
    x.quadraticCurveTo(100, 14, 120, 9);
    x.quadraticCurveTo(114, 24, 106, 38);
    x.closePath();
    fs();
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(116, 100);
    x.lineTo(128, 100);
    x.arc(128, 110, 10, -Math.PI / 2, Math.PI * 0.8);
    x.stroke();
    x.lineWidth = 6;
    base();
  }
  if (type === 'dknight') {
    x.save();
    x.translate(18, 38);
    x.scale(0.78, 0.78);
    drawPiece(x, 'knight', fill, line);
    x.restore();
    x.save();
    x.translate(0, 14);
    x.beginPath();
    x.moveTo(72, 84);
    x.bezierCurveTo(68, 64, 76, 50, 90, 46);
    x.bezierCurveTo(104, 50, 110, 64, 106, 84);
    x.closePath();
    fs();
    x.beginPath();
    x.arc(90, 32, 13, 0, Math.PI * 2);
    fs();
    x.beginPath();
    x.arc(90, 29, 16, Math.PI, 0);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(86, 4, 8, 12, 3);
    fs();
    x.restore();
  }
  if (type === 'archerstone') {
    x.beginPath();
    x.moveTo(34, 298);
    x.lineTo(146, 298);
    x.lineTo(130, 166);
    x.lineTo(50, 166);
    x.closePath();
    fs();
    x.lineWidth = 3;
    for (let yy = 190; yy < 298; yy += 24) {
      x.beginPath();
      x.moveTo(40, yy);
      x.lineTo(140, yy);
      x.stroke();
    }
    for (let yy = 178, k = 0; yy < 298; yy += 24, k++) {
      for (let xx = k % 2 ? 58 : 46; xx < 136; xx += 26) {
        x.beginPath();
        x.moveTo(xx, yy);
        x.lineTo(xx, yy + 24);
        x.stroke();
      }
    }
    x.lineWidth = 6;
    x.beginPath();
    x.roundRect(36, 150, 108, 20, 3);
    fs();
    [
      [38, 128],
      [72, 128],
      [106, 128],
    ].forEach((p) => {
      x.beginPath();
      x.roundRect(p[0], p[1], 26, 24, 3);
      fs();
    });
    x.beginPath();
    x.moveTo(68, 144);
    x.lineTo(112, 144);
    x.lineTo(103, 88);
    x.lineTo(77, 88);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(66, 138, 48, 10, 5);
    fs();
    x.lineWidth = 11;
    x.strokeStyle = line;
    x.beginPath();
    x.arc(84, 52, 34, -1.3, 1.3, false);
    x.stroke();
    x.lineWidth = 5;
    x.strokeStyle = fill;
    x.beginPath();
    x.arc(84, 52, 34, -1.3, 1.3, false);
    x.stroke();
    x.lineWidth = 3;
    x.strokeStyle = line;
    x.beginPath();
    x.moveTo(93, 19);
    x.lineTo(93, 86);
    x.stroke();
    x.lineWidth = 6;
    x.strokeStyle = line;
  }
  if (type === 'lady') {
    x.save();
    x.translate(34, 68);
    x.scale(0.62, 0.62);
    drawPiece(x, 'queen', fill, line);
    x.restore();
    x.fillStyle = line;
    x.font = 'bold 26px Arial, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('1', 90, 132);
  }
  if (type === 'reserve') {
    x.beginPath();
    x.arc(90, 62, 58, Math.PI, 0);
    x.closePath();
    fs();
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(34, 62);
    x.lineTo(84, 118);
    x.moveTo(146, 62);
    x.lineTo(96, 118);
    x.moveTo(62, 62);
    x.lineTo(88, 118);
    x.moveTo(118, 62);
    x.lineTo(92, 118);
    x.moveTo(90, 6);
    x.lineTo(90, 118);
    x.stroke();
    x.save();
    x.translate(54, 108);
    x.scale(0.4, 0.4);
    drawPiece(x, 'pawn', fill, line);
    x.restore();
  }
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
      'general',
      'emperor',
      'dragonking',
      'imperialGuard',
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
      'megaknight',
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
    makeCanvas(240, 240, (x) => drawPiece(x, 'duck', '#ffd23f', '#1b1b24')),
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
