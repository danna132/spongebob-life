export class UI {
  constructor() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      hud: $('hud'),
      clock: $('clock'),
      questText: $('questText'),
      questBar: $('questBar'),
      questNext: $('questNext'),
      prompt: $('prompt'),
      promptText: $('promptText'),
      dialogue: $('dialogue'),
      dlgName: $('dlgName'),
      dlgText: $('dlgText'),
      compass: $('compass'),
      compassArrow: $('compassArrow'),
      compassText: $('compassText'),
      minigame: $('minigame'),
      mgTrack: $('mgTrack'),
      mgZone: $('mgZone'),
      mgMarker: $('mgMarker'),
      mgCount: $('mgCount'),
      fade: $('fade'),
      endScreen: $('endScreen'),
      endStats: $('endStats'),
      titleScreen: $('titleScreen'),
    };

    this.lines = [];
    this.lineIndex = 0;
    this.typing = false;
    this.charCount = 0;
    this.fullText = '';
    this.onEnd = null;
    this.currentPrompt = null;
    this._flashTimer = null;
  }

  /* ---------------- clock / quest ---------------- */

  setClock(text) {
    this.el.clock.textContent = text;
  }

  setQuest(text, index, total, nextText) {
    this.el.questText.textContent = text;
    this.el.questBar.style.width = `${Math.round((index / total) * 100)}%`;
    this.el.questNext.textContent = nextText ? `接下来：${nextText}` : '今天最后一件小事。';
  }

  /* ---------------- prompt ---------------- */

  setPrompt(text) {
    if (text === this.currentPrompt) return;
    this.currentPrompt = text;
    if (!text) {
      this.el.prompt.classList.add('hidden');
    } else {
      this.el.promptText.textContent = text;
      this.el.prompt.classList.remove('hidden');
    }
  }

  /* ---------------- dialogue ---------------- */

  get dialogueActive() {
    return !this.el.dialogue.classList.contains('hidden');
  }

  startDialogue(lines, onEnd) {
    this.lines = lines;
    this.lineIndex = 0;
    this.onEnd = onEnd || null;
    this.el.dialogue.classList.remove('hidden');
    this.showLine();
  }

  showLine() {
    const line = this.lines[this.lineIndex];
    this.el.dlgName.textContent = line.name;
    this.fullText = line.text;
    this.charCount = 0;
    this.typing = true;
    this.el.dlgText.textContent = '';
  }

  update(dt) {
    if (this.typing) {
      this.charCount += dt * 42;
      const n = Math.floor(this.charCount);
      if (n >= this.fullText.length) {
        this.typing = false;
        this.el.dlgText.textContent = this.fullText;
      } else {
        this.el.dlgText.textContent = this.fullText.slice(0, n);
      }
    }
  }

  advanceDialogue() {
    if (!this.dialogueActive) return false;

    if (this.typing) {
      this.typing = false;
      this.el.dlgText.textContent = this.fullText;
      return true;
    }

    this.lineIndex++;
    if (this.lineIndex >= this.lines.length) {
      this.el.dialogue.classList.add('hidden');
      const cb = this.onEnd;
      this.onEnd = null;
      if (cb) cb();
    } else {
      this.showLine();
    }
    return true;
  }

  closeDialogue() {
    this.el.dialogue.classList.add('hidden');
    this.lines = [];
    this.onEnd = null;
    this.typing = false;
  }

  /* ---------------- compass ---------------- */

  setCompass(angle, distance, label) {
    if (angle === null) {
      this.el.compassArrow.style.opacity = '0.2';
      this.el.compassArrow.style.transform = 'rotate(0deg)';
      this.el.compassText.textContent = label || '';
    } else {
      this.el.compassArrow.style.opacity = '1';
      this.el.compassArrow.style.transform = `rotate(${angle}rad)`;
      this.el.compassText.textContent = label || `${Math.max(1, Math.round(distance))} m`;
    }
  }

  /* ---------------- minigame ---------------- */

  showMinigame() {
    this.el.minigame.classList.remove('hidden');
  }

  hideMinigame() {
    this.el.minigame.classList.add('hidden');
  }

  setMinigame(marker, zoneHalf, hits, need) {
    this.el.mgMarker.style.left = `${marker * 100}%`;
    this.el.mgZone.style.left = `${(0.5 - zoneHalf) * 100}%`;
    this.el.mgZone.style.width = `${zoneHalf * 200}%`;
    this.el.mgCount.textContent = `${hits} / ${need}`;
  }

  flashMinigame(ok) {
    this.el.mgTrack.classList.add(ok ? 'flash-good' : 'flash-bad');
    if (this._flashTimer) clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => {
      this.el.mgTrack.classList.remove('flash-good', 'flash-bad');
    }, 180);
  }

  /* ---------------- transitions ---------------- */

  fade(cb) {
    this.el.fade.classList.add('on');
    setTimeout(() => {
      if (cb) cb();
      setTimeout(() => this.el.fade.classList.remove('on'), 80);
    }, 340);
  }

  /* ---------------- screens ---------------- */

  hideTitle() {
    this.el.titleScreen.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
  }

  showEnd(stats) {
    this.setPrompt(null);
    this.el.minigame.classList.add('hidden');
    this.el.hud.classList.add('hidden');
    this.el.endStats.innerHTML = `
      <div>今天完成了 <span class="big">${stats.steps}</span> 件小事</div>
      <div>煎了 <span class="big">${stats.patties}</span> 个蟹肉饼${
        stats.misses > 0 ? `，翻锅失误 ${stats.misses} 次` : '，一个都没糊'
      }</div>
      <div>和 <span class="big">${stats.greeted}</span> 位邻居打了招呼</div>
      <div style="margin-top:8px;font-size:14px;color:#7b8b92">现在是 21:00，该睡觉了。晚安，比奇堡。</div>
    `;
    this.el.endScreen.classList.remove('hidden');
  }
}
