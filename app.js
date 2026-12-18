
const $ = id => document.getElementById(id);

const audio = {
  A: $("audioA"),
  B: $("audioB")
};

let context = null;
let gains = {};
let filters = {};
let volumes = { A: 0.8, B: 0.8 };
let transitionRunning = false;
let urls = {};

function setup() {
  if (context) return;

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  context = new AudioContextClass();

  ["A", "B"].forEach(key => {
    const source =
      context.createMediaElementSource(audio[key]);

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

function updateMix() {
  if (!context) return;

  const x = Number($("cross").value) / 100;

  const a = Math.cos(x * Math.PI / 2);
  const b = Math.sin(x * Math.PI / 2);

  gains.A.gain.setTargetAtTime(
    volumes.A * a,
    context.currentTime,
    0.025
  );

  gains.B.gain.setTargetAtTime(
    volumes.B * b,
    context.currentTime,
    0.025
  );

  $("mixValue").textContent =
    `A ${Math.round(a * 100)}% — B ${Math.round(b * 100)}%`;
}

["A", "B"].forEach(key => {
  const player = audio[key];

  $("file" + key).addEventListener("change", event => {
    const file = event.target.files[0];
    if (!file) return;

    setup();

    if (urls[key]) URL.revokeObjectURL(urls[key]);

    urls[key] = URL.createObjectURL(file);
    player.src = urls[key];

    $("name" + key).textContent = file.name;
    player.load();
  });

  $("play" + key).onclick = async () => {
    setup();
    await context.resume();

    if (!player.src) {
      alert("Importe une musique d'abord !");
      return;
    }

    if (player.paused) {
      await player.play();
    } else {
      player.pause();
    }

    $("play" + key).textContent =
      player.paused ? "▶" : "Ⅱ";
  };

  $("stop" + key).onclick = () => {
    player.pause();
    player.currentTime = 0;
    $("play" + key).textContent = "▶";
  };

  $("back" + key).onclick = () => {
    player.currentTime = 0;
  };

  $("vol" + key).oninput = event => {
    volumes[key] = Number(event.target.value) / 100;
    $("volLabel" + key).textContent =
      event.target.value + "%";
    updateMix();
  };

  $("bass" + key).oninput = event => {
    setup();
    const value = Number(event.target.value);

    filters[key].gain.setTargetAtTime(
      value,
      context.currentTime,
      0.04
    );

    $("bassLabel" + key).textContent =
      value + " dB";
  };

  player.addEventListener("timeupdate", () => {
    const duration = player.duration || 0;
    const current = player.currentTime || 0;

    const format = seconds => {
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60);
      return String(m).padStart(2, "0") + ":" +
             String(s).padStart(2, "0");
    };

    $("time" + key).textContent =
      format(current) + " / " + format(duration);

    $( "progress" + key).style.width =
      duration ? (current / duration * 100) + "%" : "0%";
  });
});

$("cross").oninput = () => {
  setup();
  updateMix();
};

$("center").onclick = () => {
  $("cross").value = 50;
  updateMix();
};

$("reset").onclick = () => {
  $("cross").value = 0;
  updateMix();
};

$("transition").onclick = async () => {
  setup();
  await context.resume();

  if (!audio.A.src || !audio.B.src) {
    alert("Importe deux musiques avant la transition !");
    return;
  }

  if (transitionRunning) return;

  transitionRunning = true;

  try {
    await audio.B.play();
  } catch {
    transitionRunning = false;
    alert("Impossible de lancer la deuxième musique.");
    return;
  }

  const start = Number($("cross").value);
  const duration = 8000;
  const beginning = performance.now();

  function animate(now) {
    const progress = Math.min(
      1,
      (now - beginning) / duration
    );

    $("cross").value =
      start + (100 - start) * progress;

    updateMix();

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      audio.A.pause();
      transitionRunning = false;
    }
  }

  requestAnimationFrame(animate);
};
