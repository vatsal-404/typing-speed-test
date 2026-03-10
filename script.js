// DOM Elements
const passageContainer = document.getElementById("passageContainer");
const passage = document.getElementById("passage");
const startSection = document.getElementById("startSection");
const startBtn = document.getElementById("startBtn");
const restartSection = document.getElementById("restartSection");
const restartBtn = document.getElementById("restartBtn");
const hiddenInput = document.getElementById("hiddenInput");
const resultsModal = document.getElementById("resultsModal");
const goAgainBtn = document.getElementById("goAgainBtn");

// Stats elements
const wpmElement = document.getElementById("wpm");
const accuracyElement = document.getElementById("accuracy");
const timeElement = document.getElementById("time");
const personalBestElement = document.getElementById("personalBest");

// Results elements
const resultsTitle = document.getElementById("resultsTitle");
const resultsMessage = document.getElementById("resultsMessage");
const resultsHeader = document.getElementById("resultsHeader");
const resultsIcon = document.getElementById("resultsIcon");
const resultWpm = document.getElementById("resultWpm");
const resultAccuracy = document.getElementById("resultAccuracy");
const resultCharacters = document.getElementById("resultCharacters");

// Control buttons
const difficultyButtons = document.querySelectorAll("[data-difficulty]");
const modeButtons = document.querySelectorAll("[data-mode]");

// State
let currentPassageText = "";
let currentDifficulty = "easy";
let currentMode = "timed";
let testStarted = false;
let testCompleted = false;
let startTime = null;
let timerInterval = null;
let currentCharIndex = 0;
let correctChars = 0;
let incorrectChars = 0;
let allErrors = [];
let passagesData = null;

// Constants
const TIMED_DURATION = 60; // seconds

// Initialize
async function init() {
  await loadPassages();
  loadPersonalBest();
  loadNewPassage();
  setupEventListeners();
}

// Load passages from data.json
async function loadPassages() {
  try {
    const response = await fetch("data.json");
    passagesData = await response.json();
  } catch (error) {
    console.error("Error loading passages:", error);
    passagesData = {
      easy: [
        { id: "default", text: "The quick brown fox jumps over the lazy dog." },
      ],
      medium: [
        { id: "default", text: "The quick brown fox jumps over the lazy dog." },
      ],
      hard: [
        { id: "default", text: "The quick brown fox jumps over the lazy dog." },
      ],
    };
  }
}

// Load personal best from localStorage
function loadPersonalBest() {
  const pb = localStorage.getItem("typingTestPB");
  if (pb) {
    personalBestElement.textContent = pb;
  } else {
    personalBestElement.textContent = "--";
  }
}

// Save personal best to localStorage
function savePersonalBest(wpm) {
  localStorage.setItem("typingTestPB", wpm);
  personalBestElement.textContent = wpm;
}

// Get personal best
function getPersonalBest() {
  const pb = localStorage.getItem("typingTestPB");
  return pb ? parseInt(pb) : null;
}

// Setup event listeners
function setupEventListeners() {
  // Start button
  startBtn.addEventListener("click", startTest);

  // Restart button
  restartBtn.addEventListener("click", resetTest);

  // Passage container click
  passageContainer.addEventListener("click", () => {
    if (!testCompleted) {
      hiddenInput.focus();
      if (!testStarted) {
        startTest();
      }
    }
  });

  // Hidden input
  hiddenInput.addEventListener("input", handleTyping);
  hiddenInput.addEventListener("keydown", handleKeydown);

  // Difficulty buttons
  difficultyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!testStarted) {
        difficultyButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentDifficulty = btn.dataset.difficulty;
        loadNewPassage();
      }
    });
  });

  // Mode buttons
  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!testStarted) {
        modeButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentMode = btn.dataset.mode;
        resetTimer();
      }
    });
  });

  // Go again button
  goAgainBtn.addEventListener("click", resetTest);

  // Prevent default behavior on passage
  passage.addEventListener("mousedown", (e) => {
    e.preventDefault();
  });
}

// Load new random passage
function loadNewPassage() {
  if (!passagesData) return;

  const passages = passagesData[currentDifficulty];
  const randomPassage = passages[Math.floor(Math.random() * passages.length)];
  currentPassageText = randomPassage.text;

  // Render passage
  passage.innerHTML = currentPassageText
    .split("")
    .map(
      (char, index) =>
        `<span data-index="${index}">${char === " " ? "&nbsp;" : char}</span>`,
    )
    .join("");

  // Highlight first character
  const firstChar = passage.querySelector('span[data-index="0"]');
  if (firstChar) {
    firstChar.classList.add("current");
  }
}

// Start test
function startTest() {
  if (testStarted) return;

  testStarted = true;
  startTime = Date.now();
  startSection.classList.add("hidden");
  restartSection.classList.add("visible");
  passageContainer.classList.add("typing");
  hiddenInput.focus();
  hiddenInput.value = "";

  // Start timer
  if (currentMode === "timed") {
    startTimedTimer();
  } else {
    startPassageTimer();
  }
}

// Start timed timer (countdown)
function startTimedTimer() {
  let timeLeft = TIMED_DURATION;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  timeElement.textContent = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  timerInterval = setInterval(() => {
    timeLeft--;
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timeElement.textContent = `${minutes}:${seconds.toString().padStart(2, "0")}`;

    if (timeLeft <= 0) {
      endTest();
    }
  }, 1000);
}

// Start passage timer (count up)
function startPassageTimer() {
  let timeElapsed = 0;
  const minutes = Math.floor(timeElapsed / 60);
  const seconds = timeElapsed % 60;
  timeElement.textContent = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  timerInterval = setInterval(() => {
    timeElapsed++;
    const minutes = Math.floor(timeElapsed / 60);
    const seconds = timeElapsed % 60;
    timeElement.textContent = `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }, 1000);
}

// Reset timer display
function resetTimer() {
  if (currentMode === "timed") {
    timeElement.textContent = "1:00";
  } else {
    timeElement.textContent = "0:00";
  }
}

// Handle typing
function handleTyping(e) {
  if (!testStarted || testCompleted) return;

  const typedText = hiddenInput.value;
  const typedChar = typedText[typedText.length - 1];
  const expectedChar = currentPassageText[currentCharIndex];

  if (typedChar === expectedChar) {
    // Correct character
    const span = passage.querySelector(
      `span[data-index="${currentCharIndex}"]`,
    );
    if (span) {
      span.classList.remove("current", "incorrect");
      span.classList.add("correct");
    }

    correctChars++;
    currentCharIndex++;

    // Move cursor to next character
    const nextSpan = passage.querySelector(
      `span[data-index="${currentCharIndex}"]`,
    );
    if (nextSpan) {
      nextSpan.classList.add("current");
    }

    // Check if passage is complete
    if (currentCharIndex >= currentPassageText.length) {
      endTest();
    }
  } else {
    // Incorrect character
    const span = passage.querySelector(
      `span[data-index="${currentCharIndex}"]`,
    );
    if (span) {
      span.classList.remove("current");
      span.classList.add("incorrect", "current");
    }

    incorrectChars++;

    // Track error position
    if (!allErrors.includes(currentCharIndex)) {
      allErrors.push(currentCharIndex);
    }

    currentCharIndex++;

    // Move cursor
    const nextSpan = passage.querySelector(
      `span[data-index="${currentCharIndex}"]`,
    );
    if (nextSpan) {
      nextSpan.classList.add("current");
    }

    // Check if passage is complete
    if (currentCharIndex >= currentPassageText.length) {
      endTest();
    }
  }

  updateStats();
}

// Handle keydown (for backspace)
function handleKeydown(e) {
  if (!testStarted || testCompleted) return;

  if (e.key === "Backspace" && currentCharIndex > 0) {
    e.preventDefault();

    // Remove current cursor
    const currentSpan = passage.querySelector(
      `span[data-index="${currentCharIndex}"]`,
    );
    if (currentSpan) {
      currentSpan.classList.remove("current");
    }

    // Move back
    currentCharIndex--;

    // Update the previous character
    const prevSpan = passage.querySelector(
      `span[data-index="${currentCharIndex}"]`,
    );
    if (prevSpan) {
      // Remove all classes
      prevSpan.classList.remove("correct", "incorrect");
      prevSpan.classList.add("current");
    }

    // Update hidden input
    hiddenInput.value = hiddenInput.value.slice(0, -1);
  }
}

// Update stats
function updateStats() {
  if (!testStarted) return;

  const timeElapsed = (Date.now() - startTime) / 1000; // in seconds
  const minutes = timeElapsed / 60;

  // Calculate WPM (standard word = 5 characters)
  const wordsTyped = currentCharIndex / 5;
  const wpm = minutes > 0 ? Math.round(wordsTyped / minutes) : 0;
  wpmElement.textContent = wpm;

  // Calculate accuracy
  const totalTyped = correctChars + incorrectChars;
  const accuracy =
    totalTyped > 0 ? Math.round((correctChars / totalTyped) * 100) : 100;
  accuracyElement.textContent = `${accuracy}%`;

  // Apply red color if accuracy is below 100%
  if (accuracy < 100) {
    accuracyElement.classList.add("low-accuracy");
  } else {
    accuracyElement.classList.remove("low-accuracy");
  }
}

// End test
function endTest() {
  if (testCompleted) return;

  testCompleted = true;
  clearInterval(timerInterval);
  passageContainer.classList.remove("typing");

  // Remove cursor
  const allSpans = passage.querySelectorAll("span");
  allSpans.forEach((span) => span.classList.remove("current"));

  // Calculate final stats
  const timeElapsed = (Date.now() - startTime) / 1000; // in seconds
  const minutes = timeElapsed / 60;

  // WPM calculation
  let wordsTyped;
  if (currentMode === "timed") {
    wordsTyped = currentCharIndex / 5;
  } else {
    wordsTyped = currentPassageText.length / 5;
  }
  const wpm = minutes > 0 ? Math.round(wordsTyped / minutes) : 0;

  // Accuracy calculation using all errors tracked
  const totalChars = currentCharIndex;
  const accuracy =
    totalChars > 0
      ? Math.round(((totalChars - allErrors.length) / totalChars) * 100)
      : 100;

  // Show results
  showResults(wpm, accuracy, correctChars, incorrectChars);
}

// Show results modal
function showResults(wpm, accuracy, correct, incorrect) {
  const personalBest = getPersonalBest();
  const isFirstTest = personalBest === null;
  const isNewRecord = !isFirstTest && wpm > personalBest;

  // Update results display
  resultWpm.textContent = wpm;
  resultAccuracy.textContent = `${accuracy}%`;
  resultCharacters.textContent = `${correct}/${incorrect}`;

  // Clear previous icon
  resultsIcon.innerHTML = "";
  resultsIcon.classList.remove("show");

  // Update title and message based on result type
  if (isFirstTest) {
    resultsTitle.textContent = "Baseline Established!";
    resultsTitle.className = "results-title baseline";
    resultsMessage.textContent =
      "Great first run! This is your new personal best to beat.";
    resultsIcon.innerHTML =
      '<img src="./assets/images/icon-completed.svg" alt="">';
    resultsIcon.classList.add("show");
    savePersonalBest(wpm);
  } else if (isNewRecord) {
    resultsTitle.textContent = "High Score Smashed!";
    resultsTitle.className = "results-title celebration";
    resultsMessage.textContent = `Amazing! You beat your previous best of ${personalBest} WPM!`;
    resultsIcon.innerHTML =
      '<img src="./assets/images/icon-new-pb.svg" alt="">';
    resultsIcon.classList.add("show");
    savePersonalBest(wpm);

    // Trigger confetti
    triggerConfetti();
  } else {
    resultsTitle.textContent = "Test Complete!";
    resultsTitle.className = "results-title";
    resultsMessage.textContent =
      "Solid run. Keep pushing to beat your high score.";
    resultsIcon.innerHTML =
      '<img src="./assets/images/icon-completed.svg" alt="">';
    resultsIcon.classList.add("show");
  }

  // Show modal
  resultsModal.classList.add("show");
}

// Trigger confetti animation
function triggerConfetti() {
  const duration = 3000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 2000 };

  function randomInRange(min, max) {
    return Math.random() * (max - min) + min;
  }

  const interval = setInterval(function () {
    const timeLeft = animationEnd - Date.now();

    if (timeLeft <= 0) {
      return clearInterval(interval);
    }

    const particleCount = 50 * (timeLeft / duration);

    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
    });
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
    });
  }, 250);
}

// Reset test
function resetTest() {
  // Reset state
  testStarted = false;
  testCompleted = false;
  startTime = null;
  currentCharIndex = 0;
  correctChars = 0;
  incorrectChars = 0;
  allErrors = [];

  // Clear timer
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  // Reset UI
  resultsModal.classList.remove("show");
  startSection.classList.remove("hidden");
  restartSection.classList.remove("visible");
  passageContainer.classList.remove("typing");
  hiddenInput.value = "";

  // Reset stats
  wpmElement.textContent = "0";
  accuracyElement.textContent = "100%";
  resetTimer();

  // Load new passage
  loadNewPassage();
}

// Initialize app
init();
