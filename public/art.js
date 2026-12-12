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
  if (
    type === 'pawn' ||
    type === 'peasant' ||
    type === 'soldier' ||
    type === 'stonegen' ||
    type === 'clone' ||
    type === 'angel' ||
    type === 'sergeant'
  ) {
    x.beginPath();
    x.moveTo(76, 86);
    x.bezierCurveTo(72, 112, 64, 130, 54, 148);
    x.lineTo(126, 148);
    x.bezierCurveTo(116, 130, 108, 112, 104, 86);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(64, 76, 52, 13, 6);
    fs();
    if (type === 'clone') {
      x.fillStyle = line;
      x.strokeStyle = fill;
    }
    x.beginPath();
    x.arc(90, 52, 22, 0, Math.PI * 2);
    fs();
    if (type === 'clone') {
      x.fillStyle = fill;
      x.strokeStyle = line;
    }
    base();
    if (type === 'stonegen' || type === 'sergeant') {
      x.beginPath();
      x.moveTo(88, 66);
      x.lineTo(170, 66);
      x.lineTo(170, 112);
      x.quadraticCurveTo(170, 148, 129, 172);
      x.quadraticCurveTo(88, 148, 88, 112);
      x.closePath();
      fs();
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(129, 72);
      x.lineTo(129, 166);
      x.moveTo(94, 106);
      x.lineTo(164, 106);
      x.stroke();
      x.lineWidth = 6;
      x.beginPath();
      x.arc(129, 106, 11, 0, Math.PI * 2);
      fs();
    }
    if (type === 'peasant') {
      x.beginPath();
      x.ellipse(90, 38, 36, 9, 0, 0, Math.PI * 2);
      fs();
      x.beginPath();
      x.moveTo(70, 38);
      x.lineTo(90, 8);
      x.lineTo(110, 38);
      x.closePath();
      fs();
    }
    if (type === 'soldier' || type === 'sergeant') {
      x.beginPath();
      x.arc(90, 50, 26, Math.PI, 0);
      x.closePath();
      fs();
      x.beginPath();
      x.roundRect(60, 46, 60, 10, 4);
      fs();
      x.beginPath();
      x.roundRect(86, 14, 8, 16, 3);
      fs();
    }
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
  if (type === 'knight' || type === 'jumper') {
    if (type === 'jumper') {
      x.beginPath();
      x.moveTo(62, 104);
      x.lineTo(20, 66);
      x.lineTo(36, 100);
      x.lineTo(12, 98);
      x.lineTo(40, 128);
      x.lineTo(62, 124);
      x.closePath();
      fs();
    }
    x.beginPath();
    x.moveTo(52, 150);
    x.bezierCurveTo(50, 122, 56, 98, 64, 80);
    x.bezierCurveTo(52, 70, 50, 50, 60, 38);
    x.lineTo(64, 20);
    x.lineTo(78, 32);
    x.bezierCurveTo(100, 18, 128, 38, 140, 76);
    x.bezierCurveTo(144, 88, 136, 98, 126, 97);
    x.bezierCurveTo(116, 96, 108, 94, 100, 102);
    x.bezierCurveTo(112, 114, 122, 130, 130, 150);
    x.closePath();
    fs();
    x.fillStyle = line;
    x.beginPath();
    x.arc(100, 50, 5, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    x.arc(130, 82, 3, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = fill;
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
    x.moveTo(74, 100);
    x.bezierCurveTo(68, 122, 62, 134, 54, 148);
    x.lineTo(126, 148);
    x.bezierCurveTo(118, 134, 112, 122, 106, 100);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(64, 96, 52, 12, 6);
    fs();
    x.beginPath();
    x.ellipse(90, 62, 23, 36, 0, 0, Math.PI * 2);
    fs();
    if (type === 'bishop') {
      x.beginPath();
      x.arc(90, 22, 8, 0, Math.PI * 2);
      fs();
      x.beginPath();
      x.moveTo(98, 40);
      x.lineTo(84, 66);
      x.stroke();
    } else if (type === 'mage') {
      x.beginPath();
      x.moveTo(66, 44);
      x.lineTo(74, 10);
      x.lineTo(84, 34);
      x.lineTo(92, 2);
      x.lineTo(100, 34);
      x.lineTo(110, 10);
      x.lineTo(116, 44);
      x.closePath();
      fs();
    } else {
      x.beginPath();
      x.moveTo(62, 46);
      x.lineTo(94, 4);
      x.lineTo(120, 46);
      x.closePath();
      fs();
      x.beginPath();
      x.ellipse(91, 46, 34, 8, 0, 0, Math.PI * 2);
      fs();
      x.beginPath();
      x.arc(98, 28, 4, 0, Math.PI * 2);
      fs();
    }
    base();
  }
  if (type === 'rook') {
    x.beginPath();
    x.moveTo(68, 72);
    x.lineTo(112, 72);
    x.lineTo(120, 148);
    x.lineTo(60, 148);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(54, 62, 72, 13, 4);
    fs();
    x.beginPath();
    x.moveTo(58, 62);
    x.lineTo(58, 30);
    x.lineTo(72, 30);
    x.lineTo(72, 42);
    x.lineTo(83, 42);
    x.lineTo(83, 30);
    x.lineTo(97, 30);
    x.lineTo(97, 42);
    x.lineTo(108, 42);
    x.lineTo(108, 30);
    x.lineTo(122, 30);
    x.lineTo(122, 62);
    x.closePath();
    fs();
    base();
  }
  if (type === 'queen' || type === 'king') {
    x.beginPath();
    x.moveTo(72, 80);
    x.bezierCurveTo(66, 106, 60, 128, 52, 148);
    x.lineTo(128, 148);
    x.bezierCurveTo(120, 128, 114, 106, 108, 80);
    x.closePath();
    fs();
  }
  if (type === 'queen') {
    x.beginPath();
    x.roundRect(62, 74, 56, 13, 6);
    fs();
    x.beginPath();
    x.moveTo(64, 76);
    x.lineTo(50, 38);
    x.lineTo(68, 56);
    x.lineTo(72, 30);
    x.lineTo(82, 56);
    x.lineTo(90, 26);
    x.lineTo(98, 56);
    x.lineTo(108, 30);
    x.lineTo(112, 56);
    x.lineTo(130, 38);
    x.lineTo(116, 76);
    x.closePath();
    fs();
    [
      [50, 36],
      [72, 27],
      [90, 23],
      [108, 27],
      [130, 36],
    ].forEach((p) => {
      x.beginPath();
      x.arc(p[0], p[1], 6, 0, Math.PI * 2);
      fs();
    });
    base();
  }
  if (type === 'king') {
    x.beginPath();
    x.roundRect(62, 76, 56, 13, 6);
    fs();
    x.beginPath();
    x.moveTo(64, 78);
    x.bezierCurveTo(56, 36, 124, 36, 116, 78);
    x.closePath();
    fs();
    x.beginPath();
    x.roundRect(83, 4, 14, 40, 3);
    fs();
    x.beginPath();
    x.roundRect(72, 15, 36, 13, 3);
    fs();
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
  const HEAD = (cx, cy, rx, ry, col) => {
    x.save();
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    x.clip();
    const g = x.createRadialGradient(cx - rx * 0.25, cy - ry * 0.3, ry * 0.2, cx, cy, ry * 1.1);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.7, 'rgba(0,0,0,0)');
    g.addColorStop(1, col || 'rgba(110,60,40,.3)');
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    x.restore();
  };
  const EYE = (px, py, r) => {
    x.fillStyle = 'rgba(255,255,255,.95)';
    x.beginPath();
    x.arc(px + r * 0.9, py - r * 0.9, r * 0.7, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,.6)';
    x.beginPath();
    x.arc(px - r * 0.8, py + r * 0.8, r * 0.35, 0, Math.PI * 2);
    x.fill();
  };
  const BLUSH = () => {
    E(86, 128, 15, 9, 'rgba(240,100,95,.2)', 0);
    E(170, 128, 15, 9, 'rgba(240,100,95,.2)', 0);
    E(125, 121, 3, 6, 'rgba(255,255,255,.22)', 0);
  };
  if (id === 'martin') {
    PATH(() => {
      x.moveTo(8, 256);
      x.bezierCurveTo(14, 200, 66, 182, 128, 182);
      x.bezierCurveTo(190, 182, 242, 200, 248, 256);
      x.closePath();
    }, '#b8262f');
    for (let i = 0; i < 6; i++)
      LN(
        [
          [34 + i * 36, 214 + Math.abs(2.5 - i) * 5],
          [28 + i * 40, 256],
        ],
        3,
        'rgba(70,8,14,.25)',
      );
    PATH(() => {
      x.moveTo(92, 146);
      x.lineTo(164, 146);
      x.lineTo(172, 196);
      x.bezierCurveTo(150, 208, 106, 208, 84, 196);
      x.closePath();
    }, '#cc343e');
    LN(
      [
        [90, 160],
        [166, 160],
      ],
      3,
      'rgba(70,8,14,.32)',
    );
    LN(
      [
        [88, 172],
        [168, 172],
      ],
      3,
      'rgba(70,8,14,.32)',
    );
    LN(
      [
        [86, 184],
        [170, 184],
      ],
      3,
      'rgba(70,8,14,.3)',
    );
    E(66, 118, 11, 18, '#e6c4ad');
    E(190, 118, 11, 18, '#e6c4ad');
    E(128, 112, 62, 76, '#f2d6c2');
    PATH(() => {
      x.moveTo(62, 116);
      x.bezierCurveTo(50, 58, 92, 28, 130, 30);
      x.bezierCurveTo(172, 30, 208, 58, 194, 116);
      x.bezierCurveTo(190, 88, 178, 72, 154, 66);
      x.bezierCurveTo(130, 80, 104, 76, 86, 68);
      x.bezierCurveTo(72, 80, 66, 98, 62, 116);
      x.closePath();
    }, '#3a2316');
    PATH(() => {
      x.moveTo(64, 116);
      x.bezierCurveTo(60, 172, 94, 194, 128, 194);
      x.bezierCurveTo(162, 194, 196, 172, 192, 116);
      x.bezierCurveTo(186, 146, 168, 156, 148, 157);
      x.bezierCurveTo(138, 150, 118, 150, 108, 157);
      x.bezierCurveTo(88, 156, 70, 146, 64, 116);
      x.closePath();
    }, '#3a2316');
    PATH(() => {
      x.moveTo(96, 152);
      x.bezierCurveTo(110, 140, 124, 144, 128, 150);
      x.bezierCurveTo(132, 144, 146, 140, 160, 152);
      x.bezierCurveTo(148, 164, 134, 158, 128, 157);
      x.bezierCurveTo(122, 158, 108, 164, 96, 152);
      x.closePath();
    }, '#3a2316');
    PATH(
      () => {
        x.moveTo(111, 170);
        x.quadraticCurveTo(128, 188, 145, 170);
        x.quadraticCurveTo(128, 178, 111, 170);
        x.closePath();
      },
      '#f7efe8',
      2,
    );
    E(128, 124, 10, 8, '#e2b8a2', 2);
    E(103, 100, 10, 7, '#ffffff', 2);
    E(153, 100, 10, 7, '#ffffff', 2);
    E(104, 101, 4.5, 4.5, '#4a2c18', 0);
    E(152, 101, 4.5, 4.5, '#4a2c18', 0);
    E(104, 101, 2, 2, '#120c08', 0);
    E(152, 101, 2, 2, '#120c08', 0);
    PATH(
      () => {
        x.moveTo(84, 90);
        x.bezierCurveTo(92, 76, 114, 76, 124, 88);
        x.bezierCurveTo(112, 85, 98, 87, 84, 94);
        x.closePath();
      },
      '#2c1a10',
      2,
    );
    PATH(
      () => {
        x.moveTo(172, 90);
        x.bezierCurveTo(164, 76, 142, 76, 132, 88);
        x.bezierCurveTo(144, 85, 158, 87, 172, 94);
        x.closePath();
      },
      '#2c1a10',
      2,
    );
  } else if (id === 'mittens') {
    E(128, 240, 92, 56, '#e8862c');
    E(128, 244, 50, 40, '#f7d6a0', 0);
    PATH(() => {
      x.moveTo(52, 110);
      x.lineTo(46, 26);
      x.lineTo(110, 64);
      x.closePath();
    }, '#e8862c');
    PATH(() => {
      x.moveTo(204, 110);
      x.lineTo(210, 26);
      x.lineTo(146, 64);
      x.closePath();
    }, '#e8862c');
    PATH(
      () => {
        x.moveTo(62, 96);
        x.lineTo(58, 46);
        x.lineTo(98, 70);
        x.closePath();
      },
      '#f2a0a8',
      0,
    );
    PATH(
      () => {
        x.moveTo(194, 96);
        x.lineTo(198, 46);
        x.lineTo(158, 70);
        x.closePath();
      },
      '#f2a0a8',
      0,
    );
    E(128, 142, 92, 82, '#f09a3a');
    LN(
      [
        [106, 66],
        [114, 92],
      ],
      7,
      '#b8570f',
    );
    LN(
      [
        [128, 60],
        [128, 90],
      ],
      7,
      '#b8570f',
    );
    LN(
      [
        [150, 66],
        [142, 92],
      ],
      7,
      '#b8570f',
    );
    LN(
      [
        [44, 138],
        [66, 142],
      ],
      6,
      '#b8570f',
    );
    LN(
      [
        [46, 156],
        [68, 156],
      ],
      6,
      '#b8570f',
    );
    LN(
      [
        [212, 138],
        [190, 142],
      ],
      6,
      '#b8570f',
    );
    LN(
      [
        [210, 156],
        [188, 156],
      ],
      6,
      '#b8570f',
    );
    E(128, 180, 46, 34, '#fbe2b8', 0);
    E(98, 138, 7.5, 7.5, '#0e0c12', 0);
    E(158, 138, 7.5, 7.5, '#0e0c12', 0);
    E(100.5, 135.5, 2.6, 2.6, '#ffffff', 0);
    E(160.5, 135.5, 2.6, 2.6, '#ffffff', 0);
    PATH(
      () => {
        x.moveTo(116, 164);
        x.lineTo(140, 164);
        x.lineTo(128, 177);
        x.closePath();
      },
      '#f07f8c',
      3,
    );
    x.lineWidth = 3;
    x.strokeStyle = OUT;
    x.beginPath();
    x.moveTo(128, 177);
    x.lineTo(128, 184);
    x.moveTo(112, 186);
    x.quadraticCurveTo(120, 194, 128, 184);
    x.quadraticCurveTo(136, 194, 144, 186);
    x.stroke();
    E(66, 170, 14, 8, 'rgba(242,100,110,.4)', 0);
    E(190, 170, 14, 8, 'rgba(242,100,110,.4)', 0);
    LN(
      [
        [74, 176],
        [26, 164],
      ],
      3,
      'rgba(255,255,255,.85)',
    );
    LN(
      [
        [74, 184],
        [24, 188],
      ],
      3,
      'rgba(255,255,255,.85)',
    );
    LN(
      [
        [182, 176],
        [230, 164],
      ],
      3,
      'rgba(255,255,255,.85)',
    );
    LN(
      [
        [182, 184],
        [232, 188],
      ],
      3,
      'rgba(255,255,255,.85)',
    );
  } else if (id === 'gotham') {
    PATH(() => {
      x.moveTo(10, 256);
      x.bezierCurveTo(16, 202, 70, 184, 128, 184);
      x.bezierCurveTo(186, 184, 240, 202, 246, 256);
      x.closePath();
    }, '#d22a2a');
    PATH(() => {
      x.moveTo(98, 148);
      x.lineTo(158, 148);
      x.lineTo(162, 188);
      x.quadraticCurveTo(128, 216, 94, 188);
      x.closePath();
    }, '#dcab86');
    x.beginPath();
    x.moveTo(90, 186);
    x.quadraticCurveTo(128, 222, 166, 186);
    x.lineWidth = 7;
    x.strokeStyle = '#a31c1c';
    x.stroke();
    E(66, 116, 11, 18, '#e6b08a');
    E(190, 116, 11, 18, '#e6b08a');
    E(128, 108, 62, 74, '#efbf98');
    PATH(() => {
      x.moveTo(66, 104);
      x.bezierCurveTo(62, 66, 90, 52, 128, 52);
      x.bezierCurveTo(166, 52, 194, 66, 190, 104);
      x.bezierCurveTo(186, 86, 174, 78, 160, 74);
      x.bezierCurveTo(140, 84, 116, 84, 96, 74);
      x.bezierCurveTo(84, 78, 72, 90, 66, 104);
      x.closePath();
    }, '#2d1b12');
    for (let i = 0; i < 8; i++) {
      const bx = 76 + i * 15,
        tipY = 14 + Math.abs(3.5 - i) * 7,
        lean = (i - 3.5) * 4;
      PATH(
        () => {
          x.moveTo(bx - 10, 64);
          x.lineTo(bx + lean, tipY);
          x.lineTo(bx + 10, 64);
          x.closePath();
        },
        '#2d1b12',
        3,
      );
    }
    PATH(
      () => {
        x.moveTo(70, 126);
        x.bezierCurveTo(74, 166, 100, 176, 128, 176);
        x.bezierCurveTo(156, 176, 182, 166, 186, 126);
        x.bezierCurveTo(176, 144, 160, 150, 128, 150);
        x.bezierCurveTo(96, 150, 80, 144, 70, 126);
        x.closePath();
      },
      'rgba(70,46,34,.38)',
      0,
    );
    E(103, 100, 9, 6.5, '#ffffff', 2);
    E(153, 100, 9, 6.5, '#ffffff', 2);
    E(104, 101, 4.2, 4.2, '#4a2c14', 0);
    E(152, 101, 4.2, 4.2, '#4a2c14', 0);
    E(104, 101, 1.8, 1.8, '#100a06', 0);
    E(152, 101, 1.8, 1.8, '#100a06', 0);
    PATH(
      () => {
        x.moveTo(84, 78);
        x.quadraticCurveTo(102, 66, 122, 76);
        x.lineTo(120, 82);
        x.quadraticCurveTo(102, 73, 86, 84);
        x.closePath();
      },
      '#2d1b12',
      2,
    );
    PATH(
      () => {
        x.moveTo(172, 78);
        x.quadraticCurveTo(154, 66, 134, 76);
        x.lineTo(136, 82);
        x.quadraticCurveTo(154, 73, 170, 84);
        x.closePath();
      },
      '#2d1b12',
      2,
    );
    x.beginPath();
    x.roundRect(82, 84, 42, 32, 9);
    x.fillStyle = 'rgba(200,225,245,.16)';
    x.fill();
    x.lineWidth = 6;
    x.strokeStyle = '#8c9099';
    x.stroke();
    x.beginPath();
    x.roundRect(132, 84, 42, 32, 9);
    x.fillStyle = 'rgba(200,225,245,.16)';
    x.fill();
    x.lineWidth = 6;
    x.strokeStyle = '#8c9099';
    x.stroke();
    LN(
      [
        [124, 98],
        [132, 98],
      ],
      6,
      '#8c9099',
    );
    LN(
      [
        [82, 96],
        [68, 100],
      ],
      5,
      '#8c9099',
    );
    LN(
      [
        [174, 96],
        [188, 100],
      ],
      5,
      '#8c9099',
    );
    E(128, 120, 9, 7, '#d9a07a', 3);
    PATH(
      () => {
        x.ellipse(128, 154, 22, 15, 0, 0, Math.PI * 2);
      },
      '#5a1f24',
      3,
    );
    PATH(
      () => {
        x.moveTo(108, 147);
        x.quadraticCurveTo(128, 141, 148, 147);
        x.lineTo(146, 156);
        x.quadraticCurveTo(128, 150, 110, 156);
        x.closePath();
      },
      '#ffffff',
      0,
    );
    E(128, 161, 11, 5, '#e0707c', 0);
  } else if (id === 'hikaru') {
    PATH(() => {
      x.moveTo(8, 256);
      x.bezierCurveTo(14, 204, 64, 186, 128, 186);
      x.bezierCurveTo(192, 186, 242, 204, 248, 256);
      x.closePath();
    }, '#2a2e3a');
    E(128, 196, 56, 24, '#232733');
    LN(
      [
        [112, 196],
        [110, 246],
      ],
      4,
      '#ffffff',
    );
    LN(
      [
        [144, 196],
        [146, 246],
      ],
      4,
      '#ffffff',
    );
    PATH(() => {
      x.moveTo(100, 150);
      x.lineTo(156, 150);
      x.lineTo(160, 196);
      x.lineTo(96, 196);
      x.closePath();
    }, '#dba37c');
    E(66, 118, 11, 18, '#e6b08a');
    E(190, 118, 11, 18, '#e6b08a');
    E(128, 112, 60, 72, '#ecbb96');
    PATH(() => {
      x.moveTo(68, 106);
      x.bezierCurveTo(64, 56, 100, 36, 130, 36);
      x.bezierCurveTo(166, 36, 194, 58, 188, 106);
      x.bezierCurveTo(184, 84, 170, 70, 152, 66);
      x.bezierCurveTo(130, 76, 102, 72, 86, 66);
      x.bezierCurveTo(74, 76, 70, 90, 68, 106);
      x.closePath();
    }, '#14121a');
    x.lineWidth = 9;
    x.strokeStyle = '#14161c';
    x.beginPath();
    x.arc(128, 106, 70, Math.PI * 1.05, Math.PI * 1.95);
    x.stroke();
    x.lineWidth = 3;
    x.strokeStyle = '#ff4a4a';
    x.beginPath();
    x.arc(128, 106, 70, Math.PI * 1.05, Math.PI * 1.95);
    x.stroke();
    PATH(() => {
      x.roundRect(46, 100, 24, 52, 10);
    }, '#14161c');
    E(58, 126, 5, 14, '#ff4a4a', 0);
    PATH(() => {
      x.roundRect(186, 100, 24, 52, 10);
    }, '#14161c');
    E(198, 126, 5, 14, '#ff4a4a', 0);
    LN(
      [
        [56, 150],
        [78, 172],
        [104, 176],
      ],
      4,
      '#14161c',
    );
    E(106, 176, 7, 7, '#14161c', 0);
    E(103, 106, 10, 7, '#ffffff', 3);
    E(153, 106, 10, 7, '#ffffff', 3);
    E(105, 107, 4.5, 4.5, '#241810', 0);
    E(155, 107, 4.5, 4.5, '#241810', 0);
    PATH(
      () => {
        x.moveTo(86, 96);
        x.quadraticCurveTo(102, 86, 120, 94);
        x.lineTo(118, 99);
        x.quadraticCurveTo(102, 92, 88, 102);
        x.closePath();
      },
      '#14121a',
      3,
    );
    PATH(
      () => {
        x.moveTo(170, 96);
        x.quadraticCurveTo(154, 86, 136, 94);
        x.lineTo(138, 99);
        x.quadraticCurveTo(154, 92, 168, 102);
        x.closePath();
      },
      '#14121a',
      3,
    );
    E(128, 126, 8, 6, '#d9a07a', 3);
    x.lineWidth = 5;
    x.strokeStyle = OUT;
    x.beginPath();
    x.moveTo(108, 152);
    x.quadraticCurveTo(130, 164, 152, 146);
    x.stroke();
    PATH(
      () => {
        x.moveTo(78, 138);
        x.bezierCurveTo(84, 168, 104, 178, 128, 178);
        x.bezierCurveTo(152, 178, 172, 168, 178, 138);
        x.bezierCurveTo(168, 152, 150, 160, 128, 160);
        x.bezierCurveTo(106, 160, 88, 152, 78, 138);
        x.closePath();
      },
      'rgba(60,44,36,.35)',
      0,
    );
  } else if (id === 'magnus') {
    PATH(() => {
      x.moveTo(8, 256);
      x.bezierCurveTo(14, 202, 68, 184, 128, 184);
      x.bezierCurveTo(188, 184, 242, 202, 248, 256);
      x.closePath();
    }, '#8f95a0');
    for (let i = 0; i < 7; i++)
      LN(
        [
          [30 + i * 32, 216 + Math.abs(3 - i) * 3],
          [24 + i * 34, 256],
        ],
        3,
        'rgba(40,46,58,.22)',
      );
    PATH(() => {
      x.moveTo(100, 148);
      x.lineTo(156, 148);
      x.lineTo(160, 186);
      x.lineTo(96, 186);
      x.closePath();
    }, '#e0ab88');
    E(128, 190, 42, 15, '#7b828d');
    LN(
      [
        [90, 186],
        [166, 186],
      ],
      3,
      'rgba(255,255,255,.25)',
    );
    LN(
      [
        [92, 194],
        [164, 194],
      ],
      3,
      'rgba(30,36,48,.25)',
    );
    E(128, 112, 64, 60, '#6b4a2e', 0);
    E(66, 116, 11, 18, '#eab694');
    E(190, 116, 11, 18, '#eab694');
    E(128, 110, 60, 74, '#f4cfb2');
    for (let i = 0; i < 15; i++) {
      const a = Math.PI * (1.0 + i / 14),
        cx = 128 + Math.cos(a) * 62,
        cy = 104 + Math.sin(a) * 70;
      E(cx, cy, 15 + (i % 3) * 2, 15 + (i % 2) * 2, i % 2 ? '#6b4a2e' : '#7a5836', 2);
    }
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (1.08 + i * 0.084),
        cx = 128 + Math.cos(a) * 44,
        cy = 94 + Math.sin(a) * 52;
      E(cx, cy, 12 + (i % 3) * 2, 12, i % 2 ? '#7a5836' : '#6b4a2e', 2);
    }
    E(60, 108, 13, 15, '#6b4a2e', 2);
    E(196, 108, 13, 15, '#6b4a2e', 2);
    E(58, 128, 10, 12, '#6b4a2e', 2);
    E(198, 128, 10, 12, '#6b4a2e', 2);
    E(103, 104, 10, 6.5, '#ffffff', 2);
    E(153, 104, 10, 6.5, '#ffffff', 2);
    E(104, 105, 5, 5, '#6a8fb0', 0);
    E(152, 105, 5, 5, '#6a8fb0', 0);
    E(104, 105, 2.2, 2.2, '#12161c', 0);
    E(152, 105, 2.2, 2.2, '#12161c', 0);
    LN(
      [
        [86, 92],
        [118, 89],
      ],
      5,
      '#4e3420',
    );
    LN(
      [
        [138, 89],
        [170, 92],
      ],
      5,
      '#4e3420',
    );
    LN(
      [
        [128, 108],
        [126, 126],
      ],
      3,
      'rgba(0,0,0,.22)',
    );
    E(128, 128, 8, 6, '#d9a07a', 3);
    x.lineWidth = 4;
    x.strokeStyle = OUT;
    x.beginPath();
    x.moveTo(112, 154);
    x.quadraticCurveTo(130, 160, 148, 152);
    x.stroke();
    PATH(
      () => {
        x.moveTo(74, 134);
        x.bezierCurveTo(80, 166, 104, 178, 128, 178);
        x.bezierCurveTo(152, 178, 176, 166, 182, 134);
        x.bezierCurveTo(172, 150, 152, 158, 128, 158);
        x.bezierCurveTo(104, 158, 84, 150, 74, 134);
        x.closePath();
      },
      'rgba(90,66,48,.22)',
      0,
    );
  } else if (id === 'deepblue') {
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
  } else if (id === 'engine32') {
    PATH(() => {
      x.roundRect(36, 176, 184, 90, 14);
    }, '#1f3a33');
    PATH(() => {
      x.roundRect(104, 156, 48, 26, 6);
    }, '#2a4a42');
    LN(
      [
        [128, 36],
        [128, 10],
      ],
      5,
    );
    E(128, 10, 7, 7, '#7bffb0', 3);
    PATH(() => {
      x.roundRect(46, 34, 164, 128, 22);
    }, '#c3d4cf');
    PATH(() => {
      x.roundRect(30, 76, 18, 50, 6);
    }, '#6d8a82');
    PATH(() => {
      x.roundRect(208, 76, 18, 50, 6);
    }, '#6d8a82');
    PATH(() => {
      x.roundRect(62, 50, 132, 96, 12);
    }, '#04110c');
    x.shadowColor = '#7bffb0';
    x.shadowBlur = 14;
    x.fillStyle = '#7bffb0';
    x.fillRect(82, 72, 34, 22);
    x.fillRect(140, 72, 34, 22);
    x.fillStyle = '#e8fff2';
    x.fillRect(92, 78, 10, 8);
    x.fillRect(150, 78, 10, 8);
    x.fillStyle = '#7bffb0';
    [8, 16, 24, 14, 22, 10, 18].forEach((h, i) => x.fillRect(84 + i * 14, 138 - h, 9, h));
    x.shadowBlur = 0;
    x.fillStyle = '#7bffb0';
    x.font = 'bold 40px monospace';
    x.textAlign = 'center';
    x.fillText('32', 128, 236);
    x.textAlign = 'left';
  }

  if (id === 'martin') {
    HEAD(128, 112, 62, 76, 'rgba(110,70,60,.22)');
    E(86, 128, 14, 8, 'rgba(230,120,120,.12)', 0);
    E(170, 128, 14, 8, 'rgba(230,120,120,.12)', 0);
    EYE(104, 101, 3);
    EYE(152, 101, 3);
  } else if (id === 'gotham') {
    HEAD(128, 108, 62, 74);
    BLUSH();
    EYE(104, 101, 3);
    EYE(152, 101, 3);
  } else if (id === 'hikaru') {
    HEAD(128, 112, 60, 72);
    BLUSH();
    EYE(105, 107, 3);
    EYE(155, 107, 3);
  } else if (id === 'magnus') {
    HEAD(128, 110, 60, 74);
    E(86, 130, 14, 8, 'rgba(240,110,100,.14)', 0);
    E(170, 130, 14, 8, 'rgba(240,110,100,.14)', 0);
    EYE(104, 105, 3);
    EYE(152, 105, 3);
  } else if (id === 'mittens') {
    HEAD(128, 142, 92, 82, 'rgba(60,50,70,.3)');
    PATH(
      () => {
        x.moveTo(88, 206);
        x.quadraticCurveTo(128, 226, 168, 206);
        x.lineTo(168, 216);
        x.quadraticCurveTo(128, 238, 88, 216);
        x.closePath();
      },
      '#d83a4a',
      3,
    );
    E(128, 226, 8, 8, '#ffd23f', 2);
    LN(
      [
        [124, 226],
        [132, 226],
      ],
      2,
      'rgba(90,60,0,.6)',
    );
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
    ].forEach((type) => {
      const dm =
        type === 'wall' ? [360, 180] : type === 'archer' || type === 'archerstone' ? [180, 300] : [180, 180];
      scene.textures.addCanvas(
        side + '_' + type,
        makeCanvas(dm[0], dm[1], (x) => drawPiece(x, type, fill, line)),
      );
    });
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
