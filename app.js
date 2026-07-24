(() => {
  "use strict";

  const cards = Array.isArray(window.CHAM_CARDS) ? window.CHAM_CARDS : [];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const STORAGE_KEY = "cham-card-game-v1";
  const LAYOUT_KEY = "cham-layout-preference";
  const CARD_SET_VERSION = "200-v1";
  const AVATAR_COLORS = ["#5b4fc1", "#c24e61", "#277e6b", "#9b6b2e", "#3f70a8", "#8a4c94"];

  const hostTips = [
    "Đọc to cả nội dung và cách chơi. Không thúc ép người chơi trả lời nhanh.",
    "Một khoảng lặng ngắn là bình thường. Hãy cho người chơi thời gian suy nghĩ.",
    "Không phán xét đáp án. Mục tiêu của bàn chơi là hiểu nhau, không tìm người đúng.",
    "Nếu ai đó không thoải mái, hãy bỏ qua ngay mà không hỏi lý do.",
    "Nhắc mọi người lắng nghe hết câu trước khi phản hồi hoặc đặt câu hỏi.",
    "Giữ phần hình phạt thật vui và nhẹ; không biến nó thành áp lực.",
  ];

  const defaultPlayers = {
    "Cặp đôi": ["Bạn", "Người ấy"],
    "Đội nhóm": ["Người chơi 1", "Người chơi 2", "Người chơi 3"],
    "Cá nhân": ["Bạn"],
    "Hỗn hợp": ["Người chơi 1", "Người chơi 2", "Người chơi 3", "Người chơi 4"],
  };

  let setupMode = "Cặp đôi";
  let setupNames = [...defaultPlayers[setupMode]];
  let timerId = null;
  let timerRemaining = 0;
  let timerPaused = false;
  let toastId = null;
  let state = null;
  let layoutPreference = "auto";
  try {
    layoutPreference = localStorage.getItem(LAYOUT_KEY) || "auto";
  } catch {
    layoutPreference = "auto";
  }

  const elements = {
    playerInputs: $("#playerInputs"),
    addPlayerButton: $("#addPlayerButton"),
    startButton: $("#startButton"),
    resetGameButton: $("#resetGameButton"),
    roundLimit: $("#roundLimit"),
    scoreList: $("#scoreList"),
    currentPlayerName: $("#currentPlayerName"),
    remainingCount: $("#remainingCount"),
    progressLabel: $("#progressLabel"),
    progressBar: $("#progressBar"),
    directionLabel: $("#directionLabel"),
    drawPlaceholder: $("#drawPlaceholder"),
    activeCard: $("#activeCard"),
    cardActions: $("#cardActions"),
    timerWrap: $("#timerWrap"),
    timerButton: $("#timerButton"),
    timerText: $("#timerText"),
    timerHint: $("#timerHint"),
    completeButton: $("#completeButton"),
    penaltyModal: $("#penaltyModal"),
    penaltyText: $("#penaltyText"),
    resultModal: $("#resultModal"),
    resultList: $("#resultList"),
    resultMessage: $("#resultMessage"),
    resultTitle: $("#resultTitle"),
    hostTip: $("#hostTip"),
    toast: $("#toast"),
    cardCatalog: $("#cardCatalog"),
    libraryCount: $("#libraryCount"),
  };

  function shuffle(list) {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const target = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[target]] = [copy[target], copy[index]];
    }
    return copy;
  }

  function showToast(message) {
    clearTimeout(toastId);
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    toastId = setTimeout(() => elements.toast.classList.remove("show"), 2600);
  }

  function resolvedLayout() {
    if (layoutPreference === "mobile" || layoutPreference === "desktop") return layoutPreference;
    return window.matchMedia("(min-width: 960px)").matches ? "desktop" : "mobile";
  }

  function applyLayout(preference = layoutPreference, announce = false) {
    layoutPreference = preference;
    try {
      if (preference === "auto") localStorage.removeItem(LAYOUT_KEY);
      else localStorage.setItem(LAYOUT_KEY, preference);
    } catch {
      // Giao diện vẫn đổi được nếu trình duyệt không cho phép lưu cục bộ.
    }
    document.documentElement.dataset.layout = resolvedLayout();
    if (announce) {
      showToast(document.documentElement.dataset.layout === "mobile" ? "Đã chuyển sang giao diện Mobile." : "Đã chuyển sang giao diện Windows.");
    }

    $$("[data-layout-choice]").forEach((button) => {
      button.classList.toggle("active", button.dataset.layoutChoice === document.documentElement.dataset.layout);
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.layoutChoice === document.documentElement.dataset.layout)
      );
    });
  }

  function showView(name) {
    $$(".view").forEach((view) => view.classList.toggle("active", view.dataset.view === name));
    $$(".nav-link").forEach((link) => {
      const linkedView = link.dataset.viewLink;
      link.classList.toggle("active", linkedView === name || (name === "game" && linkedView === "setup"));
    });
    if (name === "library") renderCatalog();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function minPlayersForMode(mode) {
    if (mode === "Cá nhân") return 1;
    if (mode === "Cặp đôi") return 2;
    return 3;
  }

  function maxPlayersForMode(mode) {
    if (mode === "Cá nhân") return 1;
    if (mode === "Cặp đôi") return 2;
    return 15;
  }

  function setMode(mode) {
    setupMode = mode;
    setupNames = [...defaultPlayers[mode]];
    $$(".mode-card").forEach((button) => button.classList.toggle("selected", button.dataset.mode === mode));
    renderPlayerInputs();
  }

  function renderPlayerInputs() {
    elements.playerInputs.innerHTML = setupNames
      .map(
        (name, index) => `
          <label class="player-field">
            <span style="--avatar:${AVATAR_COLORS[index % AVATAR_COLORS.length]}">${index + 1}</span>
            <input type="text" maxlength="24" value="${escapeHtml(name)}" aria-label="Tên người chơi ${index + 1}" />
            ${
              setupNames.length > minPlayersForMode(setupMode)
                ? `<button type="button" class="remove-player" data-remove-player="${index}" aria-label="Xóa người chơi ${index + 1}">×</button>`
                : ""
            }
          </label>
        `
      )
      .join("");

    elements.addPlayerButton.hidden = setupNames.length >= maxPlayersForMode(setupMode);

    $$("input", elements.playerInputs).forEach((input, index) => {
      input.addEventListener("input", () => {
        setupNames[index] = input.value;
      });
    });

    $$("[data-remove-player]", elements.playerInputs).forEach((button) => {
      button.addEventListener("click", () => {
        setupNames.splice(Number(button.dataset.removePlayer), 1);
        renderPlayerInputs();
      });
    });
  }

  function selectedLevels() {
    return $$("#levelToggles input:checked").map((input) => input.value);
  }

  function cardMatchesMode(cardItem, mode) {
    return mode === "Hỗn hợp" || cardItem.modes.includes("Tất cả") || cardItem.modes.includes(mode);
  }

  function buildFilteredDeck(mode, levels) {
    return cards.filter(
      (cardItem) =>
        cardMatchesMode(cardItem, mode) &&
        (cardItem.group === "Đặc biệt" || levels.includes(cardItem.level))
    );
  }

  function startGame() {
    if (state) {
      renderGame();
      showView("game");
      if (state.active) {
        showToast("Tiếp tục đúng ván đang chơi. Các lá đã bốc vẫn được giữ nguyên.");
      } else {
        finishGame();
        showToast("Đang mở lại kết quả ván trước. Bấm “Bắt đầu lại” để tạo ván mới.");
      }
      return;
    }

    const levels = selectedLevels();
    if (!levels.length) {
      showToast("Hãy chọn ít nhất một mức độ.");
      return;
    }

    const names = setupNames.map((name, index) => name.trim() || `Người chơi ${index + 1}`);
    const deck = buildFilteredDeck(setupMode, levels);
    if (!deck.length) {
      showToast("Không tìm thấy thẻ phù hợp với lựa chọn này.");
      return;
    }

    const requestedLimit = Number(elements.roundLimit.value);
    const targetTurns = Math.min(requestedLimit, deck.length);
    state = {
      active: true,
      mode: setupMode,
      levels,
      players: names.map((name, index) => ({ name, score: 0, color: AVATAR_COLORS[index % AVATAR_COLORS.length] })),
      turnIndex: 0,
      direction: 1,
      completedTurns: 0,
      targetTurns,
      remainingIds: shuffle(deck.map((cardItem) => cardItem.id)),
      drawnIds: [],
      currentId: null,
      currentMultiplier: 1,
      pendingDouble: false,
      cardSetVersion: CARD_SET_VERSION,
    };

    saveState();
    syncStartControls();
    renderGame();
    showView("game");
  }

  function currentPlayer() {
    return state?.players[state.turnIndex] || null;
  }

  function renderGame() {
    if (!state) return;
    const player = currentPlayer();
    elements.currentPlayerName.textContent = player?.name || "Người chơi";
    elements.remainingCount.textContent = state.remainingIds.length;
    elements.progressLabel.textContent = `Lượt ${Math.min(state.completedTurns + 1, state.targetTurns)} / ${state.targetTurns}`;
    elements.progressBar.style.width = `${Math.min(100, (state.completedTurns / state.targetTurns) * 100)}%`;
    elements.directionLabel.textContent = state.direction === 1 ? "Chiều chơi ↻" : "Chiều chơi ↺";

    elements.scoreList.innerHTML = state.players
      .map(
        (item, index) => `
          <div class="score-row ${index === state.turnIndex ? "active" : ""}">
            <span class="score-avatar" style="--avatar:${item.color}">${initials(item.name)}</span>
            <span class="score-name">${escapeHtml(item.name)}</span>
            <b class="score-points">${item.score}</b>
          </div>
        `
      )
      .join("");

    if (state.currentId) {
      const cardItem = cards.find((item) => item.id === state.currentId);
      if (cardItem) renderActiveCard(cardItem, false);
    } else {
      showDrawPlaceholder();
    }
  }

  function drawCard() {
    if (!state || state.currentId) return;
    if (!state.remainingIds.length) {
      finishGame();
      return;
    }

    state.currentId = state.remainingIds.pop();
    elements.remainingCount.textContent = state.remainingIds.length;
    const cardItem = cards.find((item) => item.id === state.currentId);
    if (!cardItem) {
      state.currentId = null;
      drawCard();
      return;
    }

    if (!Array.isArray(state.drawnIds)) state.drawnIds = [];
    if (!state.drawnIds.includes(state.currentId)) state.drawnIds.push(state.currentId);
    state.currentMultiplier = state.pendingDouble && cardItem.group !== "Đặc biệt" ? 2 : 1;
    if (state.currentMultiplier === 2) state.pendingDouble = false;
    elements.hostTip.textContent = hostTips[Math.floor(Math.random() * hostTips.length)];
    saveState();
    renderActiveCard(cardItem, true);
  }

  function renderActiveCard(cardItem, animate) {
    elements.drawPlaceholder.hidden = true;
    elements.activeCard.hidden = false;
    elements.cardActions.hidden = false;

    elements.activeCard.classList.remove("group-story", "group-bond", "group-special", "reveal");
    if (cardItem.group === "Hiểu nhau") elements.activeCard.classList.add("group-bond");
    if (cardItem.group === "Đặc biệt") elements.activeCard.classList.add("group-special");
    if (animate) {
      void elements.activeCard.offsetWidth;
      elements.activeCard.classList.add("reveal");
    }

    $("#cardGroup").textContent = cardItem.group.toUpperCase();
    $("#cardLevel").textContent = cardItem.level.toUpperCase();
    $("#cardCode").textContent = cardItem.id;
    $("#cardType").textContent = cardItem.gameType.toUpperCase();
    $("#cardTitle").textContent = cardItem.title;
    $("#cardQuestion").textContent = cardItem.content;
    $("#cardInstructions").textContent = cardItem.instructions;
    $("#cardDuration").textContent = cardItem.duration;
    $("#cardPlayers").textContent = `${cardItem.players} người`;

    const earnedPoints = cardItem.points * (state?.currentMultiplier || 1);
    $("#cardPoints").textContent = cardItem.points
      ? `+${earnedPoints} điểm${state.currentMultiplier === 2 ? " · x2" : ""}`
      : "Hiệu ứng đặc biệt";
    elements.completeButton.innerHTML = cardItem.points
      ? `Đã hoàn thành <span>+${earnedPoints}</span>`
      : "Áp dụng thẻ <span>✓</span>";

    const safetyNote = $("#safetyNote");
    safetyNote.hidden = !cardItem.safety;
    $("#safetyText").textContent = cardItem.safety || "";

    startTimer(parseDuration(cardItem.duration));
  }

  function showDrawPlaceholder() {
    stopTimer();
    elements.drawPlaceholder.hidden = false;
    elements.activeCard.hidden = true;
    elements.cardActions.hidden = true;
    elements.timerWrap.hidden = true;
  }

  function parseDuration(duration) {
    const seconds = duration.match(/(\d+)\s*giây/i);
    if (seconds) return Number(seconds[1]);
    const minutes = duration.match(/(\d+)\s*phút/i);
    if (minutes) return Number(minutes[1]) * 60;
    return 0;
  }

  function startTimer(seconds) {
    stopTimer();
    if (!seconds) {
      elements.timerWrap.hidden = true;
      return;
    }
    timerRemaining = seconds;
    timerPaused = false;
    elements.timerWrap.hidden = false;
    elements.timerButton.classList.remove("time-up");
    elements.timerText.textContent = timerRemaining;
    elements.timerHint.textContent = "Bấm để tạm dừng";
    timerId = setInterval(() => {
      if (timerPaused) return;
      timerRemaining -= 1;
      elements.timerText.textContent = Math.max(0, timerRemaining);
      if (timerRemaining <= 0) {
        stopTimer(false);
        elements.timerButton.classList.add("time-up");
        elements.timerHint.textContent = "Hết giờ · hoàn thành hoặc nhận phạt";
        showToast("Hết giờ! Quản trò chọn hoàn thành, bỏ qua hoặc nhận phạt.");
      }
    }, 1000);
  }

  function stopTimer(reset = true) {
    clearInterval(timerId);
    timerId = null;
    if (reset) {
      timerRemaining = 0;
      timerPaused = false;
      elements.timerButton?.classList.remove("time-up");
    }
  }

  function toggleTimer() {
    if (!timerRemaining || !timerId) return;
    timerPaused = !timerPaused;
    elements.timerHint.textContent = timerPaused ? "Đang tạm dừng · bấm để tiếp tục" : "Bấm để tạm dừng";
  }

  function completeCurrentCard() {
    if (!state?.currentId) return;
    const cardItem = cards.find((item) => item.id === state.currentId);
    if (!cardItem) return;

    const points = cardItem.points * (state.currentMultiplier || 1);
    state.players[state.turnIndex].score += points;

    if (cardItem.id === "DB001") state.direction *= -1;
    if (cardItem.id === "DB004") state.pendingDouble = true;

    finalizeTurn(points > 0 ? `${currentPlayer().name} nhận ${points} điểm!` : "Đã áp dụng thẻ đặc biệt.");
  }

  function skipCurrentCard() {
    if (!state?.currentId) return;
    finalizeTurn("Đã bỏ qua an toàn, không cần giải thích.");
  }

  function showPenalty() {
    if (!state?.currentId) return;
    const cardItem = cards.find((item) => item.id === state.currentId);
    if (!cardItem) return;
    stopTimer(false);
    elements.penaltyText.textContent = cardItem.penalty;
    elements.penaltyModal.hidden = false;
  }

  function finalizeTurn(message = "") {
    if (!state) return;
    stopTimer();
    state.completedTurns += 1;
    state.currentId = null;
    state.currentMultiplier = 1;
    saveState();
    if (message) showToast(message);

    if (state.completedTurns >= state.targetTurns || !state.remainingIds.length) {
      renderGame();
      setTimeout(finishGame, 280);
      return;
    }

    state.turnIndex =
      (state.turnIndex + state.direction + state.players.length) % state.players.length;
    saveState();
    renderGame();
  }

  function finishPenalty() {
    elements.penaltyModal.hidden = true;
    finalizeTurn("Đã hoàn thành hình phạt. Sang lượt tiếp theo!");
  }

  function finishGame() {
    if (!state) return;
    stopTimer();
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const maxScore = sorted[0]?.score ?? 0;
    const winners = sorted.filter((player) => player.score === maxScore);
    elements.resultList.innerHTML = sorted
      .map(
        (player) => `
          <div class="result-row ${player.score === maxScore ? "winner" : ""}">
            <span>${player.score === maxScore ? "✦ " : ""}${escapeHtml(player.name)}</span>
            <b>${player.score} điểm</b>
          </div>
        `
      )
      .join("");

    if (state.mode === "Cá nhân") {
      elements.resultTitle.textContent = "Bạn đã dành thời gian cho chính mình.";
      elements.resultMessage.textContent = `${sorted[0].score} điểm là dấu mốc cho những lần bạn đã dừng lại, suy nghĩ và thành thật với bản thân.`;
    } else if (winners.length === 1) {
      elements.resultTitle.textContent = `${winners[0].name} dẫn đầu bàn chơi!`;
      elements.resultMessage.textContent = "Điểm số chỉ là phần vui — những điều vừa hiểu thêm về nhau mới là phần đáng giữ lại.";
    } else {
      elements.resultTitle.textContent = "Một cái kết thật ăn ý!";
      elements.resultMessage.textContent = `${winners.map((item) => item.name).join(", ")} cùng dẫn đầu. Cả bàn đã có một buổi CHẠM đáng nhớ.`;
    }

    state.active = false;
    saveState();
    elements.resultModal.hidden = false;
  }

  function playMore() {
    if (!state) return;
    const extra = Math.min(6, state.remainingIds.length);
    if (!extra) {
      showToast("Bộ thẻ phù hợp đã được bốc hết.");
      return;
    }
    state.targetTurns += extra;
    state.active = true;
    elements.resultModal.hidden = true;
    saveState();
    renderGame();
    showView("game");
  }

  function newGame() {
    const hasProgress =
      state &&
      (state.completedTurns > 0 || state.currentId || (Array.isArray(state.drawnIds) && state.drawnIds.length > 0));
    if (
      hasProgress &&
      !window.confirm("Bắt đầu lại sẽ xóa toàn bộ lịch sử lá đã bốc và điểm của ván hiện tại. Bạn có chắc không?")
    ) {
      return;
    }
    stopTimer();
    state = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Vẫn bắt đầu lại trong phiên hiện tại nếu trình duyệt chặn lưu cục bộ.
    }
    elements.resultModal.hidden = true;
    setMode("Cặp đôi");
    syncStartControls();
    showView("setup");
    showToast("Đã bắt đầu lại. Toàn bộ 200 lá đã sẵn sàng.");
  }

  function leaveGame() {
    stopTimer(false);
    syncStartControls();
    showView("setup");
    showToast("Ván chơi vẫn được lưu. Bấm “Tiếp tục ván đang chơi” để quay lại.");
  }

  function saveState() {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Trò chơi vẫn hoạt động nếu trình duyệt chặn lưu cục bộ.
    }
  }

  function isLegacyCardId(id) {
    const match = /^([A-Z]{2})(\d{3})$/.exec(String(id));
    if (!match) return false;
    const number = Number(match[2]);
    if (match[1] === "TS" || match[1] === "HN") return number <= 54;
    if (match[1] === "DB") return number <= 12;
    return false;
  }

  function normalizeSavedState(saved) {
    if (
      !saved ||
      !Array.isArray(saved.players) ||
      !Array.isArray(saved.remainingIds) ||
      saved.players.length < 1
    ) {
      return null;
    }

    const levels = Array.isArray(saved.levels) && saved.levels.length
      ? saved.levels
      : ["Nhẹ nhàng", "Chân thành", "Sâu sắc"];
    const eligibleIds = buildFilteredDeck(saved.mode || "Hỗn hợp", levels).map((item) => item.id);
    const eligibleSet = new Set(eligibleIds);
    const currentId = eligibleSet.has(saved.currentId) ? saved.currentId : null;
    const remainingIds = [...new Set(saved.remainingIds.filter((id) => eligibleSet.has(id) && id !== currentId))];

    let drawnIds;
    if (Array.isArray(saved.drawnIds)) {
      drawnIds = [...new Set(saved.drawnIds.filter((id) => eligibleSet.has(id)))];
    } else {
      const remainingSet = new Set(remainingIds);
      drawnIds = eligibleIds.filter(
        (id) => isLegacyCardId(id) && !remainingSet.has(id) && id !== currentId
      );
      if (currentId) drawnIds.push(currentId);
    }
    if (currentId && !drawnIds.includes(currentId)) drawnIds.push(currentId);

    const knownIds = new Set([...remainingIds, ...drawnIds, ...(currentId ? [currentId] : [])]);
    const newlyAddedIds = eligibleIds.filter((id) => !knownIds.has(id));
    if (newlyAddedIds.length) remainingIds.push(...shuffle(newlyAddedIds));

    const completedTurns = Number.isFinite(saved.completedTurns) ? saved.completedTurns : 0;
    const oldPoolSize =
      completedTurns +
      saved.remainingIds.length +
      (saved.currentId ? 1 : 0);
    const wasPlayingFullDeck = Number(saved.targetTurns) >= oldPoolSize;
    const availableTurns = completedTurns + remainingIds.length + (currentId ? 1 : 0);
    const targetTurns = wasPlayingFullDeck
      ? availableTurns
      : Math.min(Math.max(Number(saved.targetTurns) || 18, completedTurns + 1), availableTurns);

    return {
      ...saved,
      active: Boolean(saved.active),
      levels,
      completedTurns,
      targetTurns,
      remainingIds,
      drawnIds,
      currentId,
      cardSetVersion: CARD_SET_VERSION,
    };
  }

  function restoreState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      const restored = normalizeSavedState(saved);
      if (restored) {
        state = restored;
        saveState();
        syncStartControls();
        renderGame();
        showView("game");
        if (state.active) {
          showToast("Đã khôi phục ván trước. Không có lá nào bị bốc lại.");
        } else {
          finishGame();
          showToast("Đã khôi phục kết quả ván trước. Lịch sử bốc thẻ vẫn được giữ.");
        }
        return true;
      }
    } catch {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Bỏ qua nếu trình duyệt chặn lưu cục bộ.
      }
    }
    return false;
  }

  function syncStartControls() {
    const hasSavedGame = Boolean(state);
    const label = $("span", elements.startButton);
    if (label) {
      label.textContent = !state
        ? "BẮT ĐẦU CHẠM"
        : state.active
          ? "TIẾP TỤC VÁN ĐANG CHƠI"
          : "XEM KẾT QUẢ VÁN TRƯỚC";
    }
    elements.resetGameButton.hidden = !hasSavedGame;
  }

  function catalogFilters() {
    return {
      search: $("#cardSearch").value.trim().toLocaleLowerCase("vi"),
      group: $("#groupFilter").value,
      mode: $("#modeFilter").value,
      level: $("#levelFilter").value,
    };
  }

  function renderCatalog() {
    const filters = catalogFilters();
    const filtered = cards.filter((cardItem) => {
      const haystack = [
        cardItem.id,
        cardItem.title,
        cardItem.content,
        cardItem.gameType,
        cardItem.instructions,
      ]
        .join(" ")
        .toLocaleLowerCase("vi");
      return (
        (!filters.search || haystack.includes(filters.search)) &&
        (!filters.group || cardItem.group === filters.group) &&
        (!filters.mode || cardItem.modes.includes(filters.mode)) &&
        (!filters.level || cardItem.level === filters.level)
      );
    });

    elements.libraryCount.textContent = filtered.length;
    if (!filtered.length) {
      elements.cardCatalog.innerHTML = `<div class="empty-state">Không tìm thấy lá bài phù hợp. Hãy thử bộ lọc khác.</div>`;
      return;
    }

    elements.cardCatalog.innerHTML = filtered
      .map(
        (cardItem) => `
          <article class="catalog-card" data-group="${cardItem.group}">
            <div class="catalog-top">
              <span>${cardItem.group.toUpperCase()}</span>
              <b>${cardItem.id}</b>
            </div>
            <h3>${escapeHtml(cardItem.title)}</h3>
            <div class="catalog-type">${escapeHtml(cardItem.gameType.toUpperCase())}</div>
            <p class="catalog-question">${escapeHtml(cardItem.content)}</p>
            <p class="catalog-how"><b>Cách chơi:</b> ${escapeHtml(cardItem.instructions)}</p>
            <div class="catalog-meta">
              <span>${cardItem.modes.join(" · ")}</span>
              <span>${cardItem.level}</span>
              <span>${cardItem.players} người</span>
              <span>${cardItem.duration}</span>
              <span>+${cardItem.points} điểm</span>
            </div>
            <p class="catalog-penalty"><b>Phạt:</b> ${escapeHtml(cardItem.penalty)}</p>
          </article>
        `
      )
      .join("");
  }

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    downloadFile("cham-200-la-bai.json", JSON.stringify(cards, null, 2), "application/json;charset=utf-8");
    showToast("Đã xuất bộ bài JSON.");
  }

  function exportCsv() {
    const headers = [
      "Mã",
      "Tên thẻ",
      "Chế độ",
      "Nhóm thẻ",
      "Loại game",
      "Cấp độ",
      "Số người",
      "Nội dung",
      "Cách chơi",
      "Thời gian",
      "Điểm",
      "Hình phạt",
      "Ghi chú an toàn",
    ];
    const rows = cards.map((cardItem) => [
      cardItem.id,
      cardItem.title,
      cardItem.modes.join(" | "),
      cardItem.group,
      cardItem.gameType,
      cardItem.level,
      cardItem.players,
      cardItem.content,
      cardItem.instructions,
      cardItem.duration,
      cardItem.points,
      cardItem.penalty,
      cardItem.safety,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    downloadFile("cham-200-la-bai.csv", `\uFEFF${csv}`, "text/csv;charset=utf-8");
    showToast("Đã xuất bảng 200 lá CSV.");
  }

  function initials(name) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => showToast("Trình duyệt không cho phép toàn màn hình."));
    } else {
      document.exitFullscreen?.();
    }
  }

  function bindEvents() {
    $$("[data-view-link]").forEach((button) => {
      button.addEventListener("click", () => showView(button.dataset.viewLink));
    });

    $$(".mode-card").forEach((button) => {
      button.addEventListener("click", () => setMode(button.dataset.mode));
    });

    $$("#levelToggles input").forEach((input) => {
      input.addEventListener("change", () => {
        if (!selectedLevels().length) {
          input.checked = true;
          showToast("Hãy giữ lại ít nhất một mức độ.");
        }
      });
    });

    $$("[data-layout-choice]").forEach((button) => {
      button.addEventListener("click", () => applyLayout(button.dataset.layoutChoice, true));
    });

    elements.addPlayerButton.addEventListener("click", () => {
      if (setupNames.length >= maxPlayersForMode(setupMode)) return;
      setupNames.push(`Người chơi ${setupNames.length + 1}`);
      renderPlayerInputs();
      const inputs = $$("input", elements.playerInputs);
      inputs.at(-1)?.select();
    });

    elements.startButton.addEventListener("click", startGame);
    elements.resetGameButton.addEventListener("click", newGame);
    $("#drawButton").addEventListener("click", drawCard);
    $("#skipButton").addEventListener("click", skipCurrentCard);
    $("#penaltyButton").addEventListener("click", showPenalty);
    elements.completeButton.addEventListener("click", completeCurrentCard);
    elements.timerButton.addEventListener("click", toggleTimer);
    $("#penaltyDoneButton").addEventListener("click", finishPenalty);
    $("#endGameButton").addEventListener("click", finishGame);
    $("#leaveGameButton").addEventListener("click", leaveGame);
    $("#playMoreButton").addEventListener("click", playMore);
    $("#newGameButton").addEventListener("click", newGame);
    $("#fullscreenButton").addEventListener("click", toggleFullscreen);
    $("#exportJsonButton").addEventListener("click", exportJson);
    $("#exportCsvButton").addEventListener("click", exportCsv);

    ["cardSearch", "groupFilter", "modeFilter", "levelFilter"].forEach((id) => {
      $(`#${id}`).addEventListener(id === "cardSearch" ? "input" : "change", renderCatalog);
    });

    document.addEventListener("keydown", (event) => {
      if (
        event.code === "Space" &&
        $(".game-view").classList.contains("active") &&
        !state?.currentId &&
        !event.target.matches("input, select, button")
      ) {
        event.preventDefault();
        drawCard();
      }
    });

    window.addEventListener("pagehide", saveState);
    window.addEventListener("resize", () => {
      if (layoutPreference === "auto") applyLayout(layoutPreference);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") saveState();
    });
  }

  function init() {
    if (cards.length !== 200) {
      console.warn(`Bộ bài hiện có ${cards.length} lá, cần đủ 200 lá.`);
    }
    bindEvents();
    applyLayout(layoutPreference);
    renderPlayerInputs();
    renderCatalog();
    if (!restoreState()) syncStartControls();
  }

  init();
})();
