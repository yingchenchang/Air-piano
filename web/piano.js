'use strict';

const notes = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', '高音 Do'];
const frequencies = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25];
const targets = [42, 37, 32, 27, 22, 17, 12, 7];
const song = [
  0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0,
  4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1,
  0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0,
];
const $ = selector => document.querySelector(selector);
const keys = $('#keys');
const hint = $('#hint');
const progress = $('#progress');
const connectionStatus = $('#status');
const rulerMin = 5;
const rulerMax = 50;
const playableMax = 45;
const noteWidth = 5;
const rulerScale = $('.ruler-scale');
const rulerMarker = $('#ruler-marker');
const rulerTarget = $('#ruler-target');
const rulerTargetLegend = $('#ruler-legend-target');
const rulerDirection = $('#ruler-direction');
const mode = () => $('[name=mode]:checked').value;
const history = [];

let audio;
let active = -1;
let currentDistance = -1;
let position = 0;
let heldSince = 0;
let lessonNotePlayed = false;
let port = null;
let reader = null;

for (const [index, note] of notes.entries()) {
  keys.insertAdjacentHTML('beforeend',
    `<div class="key"><b>${note}</b><small>${targets[index]} cm</small></div>`);
}

function rulerPercent(distance) {
  const clamped = Math.max(rulerMin, Math.min(rulerMax, distance));
  return 100 * (clamped - rulerMin) / (rulerMax - rulerMin);
}

for (const distance of [5, 15, 25, 35, 45, 50]) {
  rulerScale.insertAdjacentHTML('beforeend',
    `<span class="ruler-tick" style="left:${rulerPercent(distance)}%">${distance}</span>`);
}

function updateRuler() {
  const hasReading = currentDistance >= 0;
  const target = mode() === 'lesson' ? song[position] : undefined;
  const hasTarget = target !== undefined;
  rulerMarker.hidden = !hasReading;
  rulerTarget.hidden = !hasTarget;
  rulerTargetLegend.hidden = !hasTarget;

  if (hasReading) rulerMarker.style.left = `${rulerPercent(currentDistance)}%`;
  if (hasTarget) {
    const upper = playableMax - noteWidth * target;
    rulerTarget.style.left = `${rulerPercent(upper - noteWidth)}%`;
    rulerTarget.style.width = `${rulerPercent(upper) - rulerPercent(upper - noteWidth)}%`;
  }

  let direction = '移動手掌或拖曳模擬滑桿，查看距離。';
  if (hasReading && hasTarget) {
    if (active === target) {
      direction = lessonNotePlayed ? '先把手拉遠到 45 公分以上，再移回目標區。' : '已到目標區，停留一下。';
    } else {
      direction = currentDistance > targets[target] ? '← 手掌再靠近一點' : '手掌再拉遠一點 →';
    }
  } else if (hasReading) {
    direction = active < 0 ? '手掌在演奏範圍外，請移到 5～45 公分之間。' : '← 近・高音　｜　遠・低音 →';
  }
  if (rulerDirection.textContent !== direction) rulerDirection.textContent = direction;
}

function draw() {
  for (const [index, key] of Array.from(keys.children).entries()) {
    key.classList.toggle('active', active === index);
    key.classList.toggle('target', mode() === 'lesson' && song[position] === index);
  }
}

function guide() {
  if (mode() === 'free') {
    hint.textContent = '把手移到感應器上方約 5～45 公分來彈奏';
    progress.textContent = '';
  } else if (position === song.length) {
    hint.textContent = '完成！你彈完小星星了 🎉';
    progress.textContent = `${position} / ${song.length}`;
  } else {
    const next = song[position];
    const target = `${notes[next]}（約 ${targets[next]} cm）`;
    hint.textContent = lessonNotePlayed && active === next
      ? `再彈一次 ${target}：先移出這個音的距離，再移回來`
      : `目標音：${target}。移動手掌彈音，彈對就進到下一音。`;
    progress.textContent = `${position} / ${song.length}　接下來：${song.slice(position, position + 8).map(index => notes[index]).join(' · ')}`;
  }
  draw();
  updateRuler();
}

async function enableAudio() {
  audio ??= new AudioContext();
  if (audio.state !== 'running') await audio.resume();
}

function unlockAudio() {
  void enableAudio().catch(() => {
    hint.textContent = '無法啟用音效，請用 Chrome 或 Edge 點一下「重新開始」重試。';
  });
}

function playNote(index) {
  const start = audio.currentTime;
  const duration = 0.375;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.value = frequencies[index];
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration - 0.02);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function updateDistance(distance) {
  currentDistance = distance;
  let note = -1;
  if (distance >= rulerMin && distance < playableMax) {
    note = Math.min(notes.length - 1, Math.floor((playableMax - distance) / noteWidth));
    const previousUpper = playableMax - noteWidth * active;
    if (active >= 0 && distance >= previousUpper - noteWidth - 0.7 &&
        distance < previousUpper + 0.7) {
      note = active;
    }
  }
  $('#reading').innerHTML = distance >= 0
    ? `${distance.toFixed(1)} cm <span class="now">${notes[note] ?? '範圍外'}</span>`
    : '沒有偵測到手';
  if (note === active) {
    updateRuler();
    return;
  }
  active = note;
  heldSince = performance.now();
  lessonNotePlayed = false;
  if (mode() === 'lesson') {
    guide();
    return;
  }
  if (note >= 0 && audio?.state === 'running') {
    playNote(note);
  }
  draw();
  updateRuler();
}

function acceptDistance(line) {
  if (!/^-?\d+(?:\.\d+)?$/.test(line.trim())) return;
  const distance = Number(line);
  if (distance < 0) {
    history.length = 0;
    updateDistance(-1);
    return;
  }
  history.push(distance);
  if (history.length > 3) history.shift();
  const sorted = [...history].sort((first, second) => first - second);
  updateDistance(sorted[Math.floor(sorted.length / 2)]);
}

async function connect() {
  if (!navigator.serial) {
    connectionStatus.textContent = '此瀏覽器不支援 Web Serial，請改用 Chrome 或 Edge。';
    return;
  }
  unlockAudio();
  $('#connect').disabled = true;
  let message = '已中斷連線';
  try {
    const selected = await navigator.serial.requestPort();
    await selected.open({ baudRate: 115200 });
    port = selected;
    $('#disconnect').disabled = false;
    $('#sim').disabled = true;
    updateDistance(-1);
    connectionStatus.textContent = '已連線，開始移動手掌吧！';
    reader = port.readable.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop();
      if (buffer.length > 128) buffer = '';
      lines.forEach(acceptDistance);
    }
  } catch (error) {
    message = error.name === 'NotFoundError' ? '尚未選擇序列埠' : `序列埠連線錯誤：${error.message}`;
  } finally {
    reader?.releaseLock();
    reader = null;
    try {
      await port?.close();
    } catch (error) {
      message = `無法關閉序列埠：${error.message}`;
    }
    port = null;
    history.length = 0;
    $('#connect').disabled = false;
    $('#disconnect').disabled = true;
    $('#sim').disabled = false;
    connectionStatus.textContent = message;
    updateDistance(-1);
  }
}

async function disconnect() {
  $('#disconnect').disabled = true;
  try {
    await reader?.cancel();
  } catch {
    // connect() handles the read failure and releases the port.
  }
}

function reset() {
  unlockAudio();
  position = 0;
  heldSince = performance.now();
  lessonNotePlayed = false;
  guide();
}

$('#connect').onclick = connect;
$('#disconnect').onclick = disconnect;
$('#reset').onclick = reset;
document.querySelectorAll('[name=mode]').forEach(input => { input.onchange = reset; });
const slider = $('#sim');
slider.addEventListener('pointerdown', unlockAudio);
slider.addEventListener('keydown', unlockAudio);
slider.addEventListener('input', () => {
  $('#simValue').textContent = slider.value;
  if (!port) updateDistance(Number(slider.value));
});
setInterval(() => {
  if (mode() !== 'lesson' || lessonNotePlayed || active < 0 ||
      audio?.state !== 'running' || performance.now() - heldSince < 180) return;
  playNote(active);
  lessonNotePlayed = true;
  if (active === song[position]) position += 1;
  guide();
}, 30);
guide();
