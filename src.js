import './style.css';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const icon = (name, size=18) => { const paths={play:'<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',pause:'<path d="M8 5v14M16 5v14"/>',back:'<path d="M19 12H5m0 0 5-5m-5 5 5 5"/>',upload:'<path d="M12 16V4m0 0L8 8m4-4 4 4M4 17v3h16v-3"/>',cut:'<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="m8 7.5 11 8M8 16.5 19 8"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',volume:'<path d="M4 10v4h4l5 4V6L8 10H4zm12-1a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',expand:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',skipback:'<path d="M5 5v14M19 6 8 12l11 6z"/>',skip:'<path d="M19 5v14M5 6l11 6-11 6z"/>',check:'<path d="m5 12 4 4L19 6"/>',film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4M17 9h4m-4 6h4"/>',download:'<path d="M12 4v11m0 0 4-4m-4 4-4-4M4 18v2h16v-2"/>'};return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||''}</svg>`};
const app=document.querySelector('#app');
app.innerHTML = `
<header>
  <div class="brand"><span>${icon('cut')}</span>Decupa</div>
  <button id="changeVideo" class="icon-btn" aria-label="Trocar vídeo" title="Trocar vídeo">${icon('upload')}</button>
  <button id="exportBtn" class="primary" title="Exportar lista em TXT">${icon('download',16)} Exportar lista</button>
</header>
<main>
  <section aria-label="Prévia do vídeo">
    <div class="preview-heading"><h1 id="projectName">Novo vídeo</h1><span id="timeDisplay"></span></div>
    <div class="player" id="player">
      <video id="video" playsinline preload="metadata"></video>
      <div class="empty-player" id="emptyPlayer">
        <span class="empty-icon">${icon('film',28)}</span>
        <button class="primary" id="chooseVideo">${icon('plus')} Adicionar vídeo</button>
      </div>
    </div>
    <div class="transport">
      <button class="icon-btn" id="volume" aria-label="Alternar áudio" aria-pressed="false">${icon('volume')}</button>
      <button class="icon-btn" id="stepBack" aria-label="Voltar 5 segundos">${icon('skipback')}</button>
      <button class="play" id="play" aria-label="Reproduzir">${icon('play',23)}</button>
      <button class="icon-btn" id="stepForward" aria-label="Avançar 5 segundos">${icon('skip')}</button>
      <button class="icon-btn" id="fullscreen" aria-label="Tela cheia">${icon('expand')}</button>
    </div>
  </section>
  <section class="timeline-section" aria-label="Timeline">
    <div class="panel-heading"><h2>Timeline</h2><div class="zoom">
      <button id="zoomOut" aria-label="Diminuir zoom">${icon('minus',16)}</button>
      <span id="zoomLabel">100%</span>
      <button id="zoomIn" aria-label="Aumentar zoom">${icon('plus',16)}</button>
    </div></div>
    <div class="timeline-body">
      <div class="track-labels">
        <span title="Vídeo" aria-label="Vídeo">${icon('film',15)}</span>
        <span title="Áudio" aria-label="Áudio">${icon('volume',15)}</span>
      </div>
      <div class="timeline-view">
        <div class="timeline-scroll" id="timelineScroll" tabindex="0" aria-label="Arraste para mover, pince com dois dedos para ampliar ou use as setas">
          <div class="timeline-inner" id="timelineInner">
            <div class="ruler" id="ruler"></div>
            <div class="tracks" id="tracks">
              <div class="video-track" id="videoTrack"></div>
              <canvas id="waveform" aria-label="Forma de onda do áudio"></canvas>
              <div class="saved-ranges" id="savedRanges"></div>
              <div class="selection" id="selection"></div>
            </div>
          </div>
        </div>
        <div class="playhead" aria-hidden="true"></div>
      </div>
    </div>
    <div class="edit-actions">
      <button id="trimLeft" title="Cortar antes do cursor"><span aria-hidden="true">◀│</span>À esquerda</button>
      <button id="split" class="primary" title="Dividir no cursor">${icon('cut')} Dividir</button>
      <button id="trimRight" title="Cortar depois do cursor"><span aria-hidden="true">│▶</span>À direita</button>
    </div>
    <div class="selection-tools">
      <span id="selectionTime" aria-label="Início e fim da seleção">—</span>
      <button id="previewSelection" class="icon-btn" aria-label="Prévia do trecho" title="Prévia do trecho">${icon('play',16)}</button>
      <button id="resetSelection" class="icon-btn" aria-label="Restaurar seleção" title="Restaurar seleção">↺</button>
      <button id="addClip">${icon('check',16)} <span>Salvar trecho</span></button>
    </div>
  </section>
  <section class="clip-section" aria-label="Trechos salvos">
    <div class="panel-heading"><h2>Trechos <span id="count">0</span></h2></div>
    <div id="clips" class="clips"></div>
  </section>
</main>
<input id="file" type="file" accept="video/*" hidden>
<div id="toast" role="status"></div>`;

const $=s=>document.querySelector(s), video=$('#video'), file=$('#file');
let url='', duration=0, markIn=null, markOut=null, clips=[], zoom=1, peaks=[], audioContext, thumbs=[], playingClip=null;
const format=t=>{if(!Number.isFinite(t))return '00:00.0';let m=Math.floor(t/60),s=Math.floor(t%60),d=Math.floor((t%1)*10);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${d}`};
function toast(message){let el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),3000)}
const timeline = $('#timelineScroll');
const tracks = $('#tracks');
let activeClip = null;
let syncedScroll = 0;
const timelinePointers = new Map();
let drag = null;
let pinch = null;
let timelinePaint = 0;
let suppressClick = false;

function setTime(time, follow = true) {
  if (!duration) return;
  video.currentTime = Math.max(0, Math.min(duration, time));
  updateTime(follow);
}

function updateTime(follow = true) {
  $('#timeDisplay').innerHTML = `${format(video.currentTime)} <i>/</i> ${format(duration)}`;
  if (follow) {
    timeline.scrollLeft = duration ? video.currentTime / duration * tracks.clientWidth : 0;
    syncedScroll = timeline.scrollLeft;
  }
}

function updateMarks() {
  const selection = $('#selection');
  selection.hidden = !duration;
  $('#selectionTime').textContent = duration ? `${format(markIn)} – ${format(markOut)}` : '—';
  $('#addClip span').textContent = activeClip ? 'Atualizar' : 'Salvar trecho';
  if (duration) {
    selection.style.left = `${markIn / duration * 100}%`;
    selection.style.width = `${(markOut - markIn) / duration * 100}%`;
  }
}

function renderClips() {
  $('#count').textContent = clips.length;
  $('#savedRanges').innerHTML = clips.map(clip =>
    `<span style="left:${clip.start / duration * 100}%; width:${(clip.end - clip.start) / duration * 100}%"></span>`
  ).join('');
  $('#clips').innerHTML = clips.length ? clips.map((clip, index) => `
    <div class="clip-card">
      <button class="clip-play" data-play="${index}" aria-label="Reproduzir trecho ${index + 1}">${icon('play',16)}</button>
      <button class="clip-details" data-edit="${index}" aria-pressed="${clip === activeClip}">
        <strong>Trecho ${index + 1}</strong><span>${format(clip.start)} – ${format(clip.end)}</span>
      </button>
      <button class="delete" data-delete="${index}" aria-label="Excluir trecho ${index + 1}">${icon('trash',17)}</button>
    </div>`
  ).join('') : '<p class="empty-clips">Nenhum trecho salvo</p>';
}

function drawRuler() {
  const count = Math.max(2, Math.ceil(tracks.clientWidth / 64));
  $('#ruler').innerHTML = Array.from({length: count + 1}, (_, index) =>
    `<span style="left:${index / count * 100}%">${format(duration * index / count)}</span>`
  ).join('');
}
function drawWave(){let canvas=$('#waveform'),w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;let ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);ctx.fillStyle='#a9d9ca';let bars=Math.floor(w/4);for(let i=0;i<bars;i++){let val=peaks.length?peaks[Math.min(peaks.length-1,Math.floor(i/bars*peaks.length))]:0;let bh=Math.max(2,val*(h-10));ctx.fillRect(i*4,(h-bh)/2,2,bh)}}
async function makeWave(f, source){try{audioContext?.close();audioContext=new (window.AudioContext||window.webkitAudioContext)();let data=await f.arrayBuffer();let buffer=await audioContext.decodeAudioData(data);if(source!==url)return;let channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));let samples=1600,step=Math.max(1,Math.floor(buffer.length/samples));peaks=Array.from({length:samples},(_,i)=>{let max=0;for(let j=i*step;j<Math.min((i+1)*step,buffer.length);j+=Math.max(1,Math.floor(step/100))){for(const channel of channels)max=Math.max(max,Math.abs(channel[j]))}return max});drawWave()}catch(e){if(source!==url)return;peaks=[];drawWave();toast('Não foi possível gerar a forma de onda deste arquivo.')}}
async function makeThumbnails(source){let v=document.createElement('video');v.muted=true;v.preload='auto';v.src=source;await new Promise((resolve,reject)=>{v.onloadedmetadata=resolve;v.onerror=reject});let canvas=document.createElement('canvas');canvas.width=140;canvas.height=80;let ctx=canvas.getContext('2d');let result=[];for(let i=0;i<12;i++){v.currentTime=Math.min(v.duration-.01, v.duration*(i+.5)/12);await new Promise(resolve=>{v.onseeked=resolve;setTimeout(resolve,1000)});try{ctx.drawImage(v,0,0,140,80);result.push(canvas.toDataURL('image/jpeg',.65))}catch{}}if(source!==url)return;thumbs=result;$('#videoTrack').innerHTML=thumbs.map(src=>`<img src="${src}" alt="">`).join('')}
function loadVideo(media) {
  if (!media) return;
  video.pause();
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(media);
  duration = 0;
  markIn = markOut = null;
  clips = [];
  activeClip = playingClip = null;
  peaks = [];
  $('#videoTrack').replaceChildren();
  $('#projectName').textContent = media.name;
  $('#emptyPlayer').hidden = true;
  video.src = url;
  video.load();
  renderClips();
  updateMarks();
  updateTime();
  drawRuler();
  drawWave();
  makeWave(media, url);
  makeThumbnails(url).catch(() => {});
}

file.onchange = () => {
  loadVideo(file.files[0]);
  file.value = '';
};
$('#chooseVideo').onclick = $('#changeVideo').onclick = () => file.click();
video.onloadedmetadata = () => {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return;
  duration = video.duration;
  markIn = 0;
  markOut = duration;
  updateMarks();
  drawRuler();
  updateTime();
};
video.ontimeupdate = () => {
  if (playingClip && video.currentTime >= playingClip.end) {
    const end = playingClip.end;
    playingClip = null;
    video.pause();
    setTime(end);
  }
  updateTime(!video.paused);
};
video.onplay = video.onpause = () => {
  $('#play').innerHTML = icon(video.paused ? 'play' : 'pause', 23);
  $('#play').setAttribute('aria-label', video.paused ? 'Reproduzir' : 'Pausar');
};
video.onerror = () => {
  $('#emptyPlayer').hidden = false;
  toast('Não foi possível abrir este vídeo.');
};

function pauseForEdit() {
  video.pause();
  playingClip = null;
}
function playSelection(selection) {
  playingClip = selection;
  setTime(selection.start);
  video.play().catch(() => toast('Não foi possível reproduzir o vídeo.'));
}
$('#play').onclick = () => {
  if (!duration) return toast('Adicione um vídeo primeiro.');
  if (video.paused) {
    playingClip = null;
    video.play().catch(() => toast('Não foi possível reproduzir o vídeo.'));
  } else pauseForEdit();
};
$('#stepBack').onclick = () => setTime(video.currentTime - 5);
$('#stepForward').onclick = () => setTime(video.currentTime + 5);
$('#volume').onclick = () => {
  video.muted = !video.muted;
  $('#volume').setAttribute('aria-pressed', video.muted);
};
$('#fullscreen').onclick = () => {
  if (duration) video.requestFullscreen?.().catch(() => toast('Tela cheia indisponível.'));
};

function seekToTimelineScroll() {
  syncedScroll = timeline.scrollLeft;
  setTime(syncedScroll / tracks.clientWidth * duration, false);
}

timeline.addEventListener('scroll', () => {
  if (!duration || timeline.scrollLeft === syncedScroll) return;
  pauseForEdit();
  seekToTimelineScroll();
});

function pinchGeometry() {
  const [first, second] = timelinePointers.values();
  return {
    distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
    center: (first.x + second.x) / 2,
  };
}

timeline.addEventListener('pointerdown', event => {
  if (!duration || event.button !== 0 || timelinePointers.size >= 2) return;
  if (timelinePointers.size && event.pointerType !== 'touch') return;
  const point = { x: event.clientX, y: event.clientY };
  timelinePointers.set(event.pointerId, point);
  timeline.setPointerCapture(event.pointerId);
  pauseForEdit();
  if (timelinePointers.size === 1) {
    suppressClick = false;
    drag = { x: point.x, scroll: timeline.scrollLeft };
    return;
  }
  const { distance, center } = pinchGeometry();
  const trackLeft = tracks.getBoundingClientRect().left;
  pinch = {
    distance,
    zoom,
    anchor: (center - trackLeft) / tracks.clientWidth,
  };
  drag = null;
  suppressClick = true;
});

timeline.addEventListener('pointermove', event => {
  if (!timelinePointers.has(event.pointerId)) return;
  timelinePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pinch) {
    const { distance, center } = pinchGeometry();
    setZoom(pinch.zoom * distance / pinch.distance, { anchor: pinch.anchor, center });
    return;
  }
  if (!drag) return;
  const distance = event.clientX - drag.x;
  if (Math.abs(distance) > 4) suppressClick = true;
  if (suppressClick) {
    timeline.scrollLeft = drag.scroll - distance;
    seekToTimelineScroll();
  }
});

function endTimelineGesture(event) {
  if (!timelinePointers.delete(event.pointerId)) return;
  pinch = null;
  const [remaining] = timelinePointers.values();
  drag = remaining ? { x: remaining.x, scroll: timeline.scrollLeft } : null;
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  timeline.addEventListener(event, endTimelineGesture);
}
timeline.addEventListener('click', event => {
  if (suppressClick || !duration) return;
  pauseForEdit();
  setTime((event.clientX - tracks.getBoundingClientRect().left) / tracks.clientWidth * duration);
});
timeline.addEventListener('keydown', event => {
  if (!duration || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  pauseForEdit();
  setTime(video.currentTime + (event.key === 'ArrowLeft' ? -0.1 : 0.1));
});

function trim(side) {
  if (!duration) return toast('Adicione um vídeo primeiro.');
  const time = video.currentTime;
  if (time <= markIn || time >= markOut) return toast('Posicione o cursor dentro do trecho.');
  pauseForEdit();
  if (side === 'left') markIn = time;
  else markOut = time;
  updateMarks();
}
$('#trimLeft').onclick = () => trim('left');
$('#trimRight').onclick = () => trim('right');

$('#split').onclick = () => {
  if (!duration) return toast('Adicione um vídeo primeiro.');
  const time = video.currentTime;
  if (time <= markIn || time >= markOut) return toast('Posicione o cursor dentro do trecho.');
  pauseForEdit();
  const left = { start: markIn, end: time };
  const right = { start: time, end: markOut };
  if (activeClip) clips.splice(clips.indexOf(activeClip), 1, left, right);
  else clips.push(left, right);
  activeClip = right;
  markIn = time;
  renderClips();
  updateMarks();
  toast('Trecho dividido em dois.');
};

$('#previewSelection').onclick = () => {
  if (duration) playSelection({ start: markIn, end: markOut });
};
function resetSelection() {
  activeClip = null;
  markIn = 0;
  markOut = duration;
}
$('#resetSelection').onclick = () => {
  if (!duration) return;
  resetSelection();
  renderClips();
  updateMarks();
};
$('#addClip').onclick = () => {
  if (!duration) return toast('Adicione um vídeo primeiro.');
  if (activeClip) Object.assign(activeClip, { start: markIn, end: markOut });
  else {
    clips.push({ start: markIn, end: markOut });
    resetSelection();
  }
  renderClips();
  updateMarks();
  toast('Trecho salvo.');
};
$('#clips').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { delete: remove, play, edit } = button.dataset;
  if (remove !== undefined) {
    const [removed] = clips.splice(Number(remove), 1);
    if (removed === activeClip) resetSelection();
    if (removed === playingClip) pauseForEdit();
  } else if (edit !== undefined) {
    pauseForEdit();
    activeClip = clips[edit];
    markIn = activeClip.start;
    markOut = activeClip.end;
    setTime(markIn);
  } else if (play !== undefined) {
    playSelection(clips[play]);
    return;
  }
  renderClips();
  updateMarks();
};

function setZoom(value, gesture) {
  zoom = Math.max(1, Math.min(8, value));
  $('#timelineInner').style.flexBasis = `${zoom * 100}%`;
  $('#zoomLabel').textContent = `${Math.round(zoom * 100)}%`;
  if (gesture) {
    const bounds = timeline.getBoundingClientRect();
    const offset = gesture.center - (bounds.left + bounds.width / 2);
    timeline.scrollLeft = gesture.anchor * tracks.clientWidth - offset;
    seekToTimelineScroll();
  } else {
    updateTime();
  }
  if (!timelinePaint) {
    timelinePaint = requestAnimationFrame(() => {
      timelinePaint = 0;
      drawRuler();
      drawWave();
    });
  }
}
$('#zoomIn').onclick = () => setZoom(zoom * 2);
$('#zoomOut').onclick = () => setZoom(zoom / 2);
new ResizeObserver(() => setZoom(zoom)).observe(timeline);
document.addEventListener('keydown', event => {
  if (event.target.matches('input, textarea, button')) return;
  if (event.key.toLowerCase() === 'i') trim('left');
  if (event.key.toLowerCase() === 'o') trim('right');
  if (event.key.toLowerCase() === 's') $('#split').click();
  if (event.code === 'Space') {
    event.preventDefault();
    $('#play').click();
  }
});

$('#exportBtn').onclick=async()=>{if(!clips.length)return toast('Adicione pelo menos um corte para exportar.');let text='DECUPAGEM — '+$('#projectName').innerText+'\n\n'+clips.map((c,i)=>`Corte ${String(i+1).padStart(2,'0')} | Início: ${format(c.start)} | Fim: ${format(c.end)} | Duração: ${format(c.end-c.start)}`).join('\n');if(Capacitor.isNativePlatform()){try{const saved=await Filesystem.writeFile({path:'decupagem.txt',data:text,directory:Directory.Cache,encoding:Encoding.UTF8});await Share.share({title:'Lista de cortes',url:saved.uri,dialogTitle:'Compartilhar lista de cortes'});}catch(e){toast('Não foi possível compartilhar a lista.');}return}let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download='decupagem.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Lista de cortes exportada em TXT.')};
renderClips();
updateMarks();
updateTime();
