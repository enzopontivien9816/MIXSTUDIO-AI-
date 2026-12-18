
const audio = {
  A: document.getElementById("audioA"),
  B: document.getElementById("audioB")
};

let context;
let gains = {};
let filters = {};
let volumes = { A: 0.8, B: 0.8 };
let busy = false;

function setup() {
  if (context) return;

  context = new (window.AudioContext || window.webkitAudioContext)();

  ["A","B"].forEach(key => {
    const source = context.createMediaElementSource(audio[key]);
    filters[key] = context.createBiquadFilter();
    filters[key].type = "lowshelf";
    filters[key].frequency.value = 180;

    gains[key] = context.createGain();

    source.connect(filters[key]);
    filters[key].connect(gains[key]);
    gains[key].connect(context.destination);
  });

  updateMix();
}

["A","B"].forEach(key => {
  document.getElementById("file"+key).onchange = e => {
    const file = e.target.files[0];
    if (!file) return;

    audio[key].src = URL.createObjectURL(file);
    document.getElementById("name"+key).textContent = file.name;
    setup();
  };

  document.getElementById("vol"+key).oninput = e => {
    volumes[key] = e.target.value / 100;
    updateMix();
  };

  document.getElementById("bass"+key).oninput = e => {
    setup();
    filters[key].gain.setTargetAtTime(
      Number(e.target.value),
      context.currentTime, 0.04
    );
  };
});

async function play(key) {
  setup();
  await context.resume();

  if (!audio[key].src) {
    alert("Charge une musique d'abord !");
    return;
  }

  if (audio[key].paused) audio[key].play();
  else audio[key].pause();
}

function stop(key) {
  audio[key].pause();
  audio[key].currentTime = 0;
}

function updateMix() {
  if (!context) return;

  const x = Number(document.getElementById("cross").value) / 100;
  const a = Math.cos(x * Math.PI / 2);
  const b = Math.sin(x * Math.PI / 2);

  gains.A.gain.setTargetAtTime(
    volumes.A * a, context.currentTime, 0.025
  );
  gains.B.gain.setTargetAtTime(
    volumes.B * b, context.currentTime, 0.025
  );

  document.getElementById("mixValue").textContent =
    `A ${Math.round(a*100)}% · B ${Math.round(b*100)}%`;
}

document.getElementById("cross").oninput = () => {
  setup();
  updateMix();
};

function center() {
  document.getElementById("cross").value = 50;
  updateMix();
}

function resetMix() {
  document.getElementById("cross").value = 0;
  updateMix();
}

async function transition() {
  setup();
  await context.resume();

  if (!audio.A.src || !audio.B.src) {
    alert("Charge deux musiques !");
    return;
  }

  if (busy) return;
  busy = true;

  try {
    await audio.B.play();
  } catch {
    busy = false;
    alert("Clique d'abord sur lecture pour autoriser le son.");
    return;
  }

  const start = Number(document.getElementById("cross").value);
  const duration = 8000;
  const beginning = performance.now();

  function animate(now) {
    const progress = Math.min(1, (now - beginning) / duration);

    document.getElementById("cross").value =
      start + (100 - start) * progress;

    updateMix();

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      audio.A.pause();
      busy = false;
    }
  }

  requestAnimationFrame(animate);
}
