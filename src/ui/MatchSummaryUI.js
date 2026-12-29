const formatDuration = (sec) => {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${String(rem).padStart(2, '0')}s`;
};

export class MatchSummaryUI {
  constructor(root, { text, onPlayAgain, onBackLobby }) {
    this.root = root;
    this.text = text;
    this.onPlayAgain = onPlayAgain;
    this.onBackLobby = onBackLobby;

    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop summary-modal';
    this.el.hidden = true;
    this.root.appendChild(this.el);
  }

  show(summary, text) {
    this.text = text || this.text;
    const t = this.text;
    const title = summary.survived ? t.matchEnded : t.eliminated;
    this.el.innerHTML = `
      <div class="modal-card glass summary-card">
        <p class="eyebrow">${t.title}</p>
        <h2>${title}</h2>
        <div class="summary-grid">
          <div class="stat-box"><span>${t.rank}</span><strong>#${summary.rank} / ${summary.totalParticipants}</strong></div>
          <div class="stat-box"><span>${t.kills}</span><strong>${summary.kills}</strong></div>
          <div class="stat-box"><span>${t.maxLevel}</span><strong>Lv ${summary.maxLevel}</strong></div>
          <div class="stat-box"><span>${t.maxBiomass}</span><strong>${summary.maxBiomass}</strong></div>
          <div class="stat-box"><span>${t.survivalTime}</span><strong>${formatDuration(summary.survivalSeconds)}</strong></div>
          <div class="stat-box highlight"><span>${t.coinsEarned}</span><strong>+${summary.coinsEarned}</strong></div>
        </div>
        <div class="modal-actions horizontal">
          <button type="button" class="primary" data-action="again">${t.playAgain}</button>
          <button type="button" data-action="lobby">${t.backLobby}</button>
        </div>
      </div>
    `;
    this.el.querySelector('[data-action="again"]').addEventListener('click', () => {
      this.hide();
      this.onPlayAgain?.();
    });
    this.el.querySelector('[data-action="lobby"]').addEventListener('click', () => {
      this.hide();
      this.onBackLobby?.();
    });
    this.el.hidden = false;
  }

  hide() {
    this.el.hidden = true;
  }
}
