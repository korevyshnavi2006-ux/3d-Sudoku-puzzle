const boardElement = document.getElementById("sudoku-board");
const messageElement = document.getElementById("message");
const difficultyLabel = document.getElementById("difficulty-label");
const mistakeCountElement = document.getElementById("mistake-count");
const completionLabel = document.getElementById("completion-label");
const difficultyButtons = document.querySelectorAll(".difficulty-btn");
const newGameButton = document.getElementById("new-game-btn");
const checkButton = document.getElementById("check-btn");
const solveButton = document.getElementById("solve-btn");
const resetButton = document.getElementById("reset-btn");

const difficultyMap = {
  beginner: 36,
  intermediate: 46,
  advanced: 54
};

let currentDifficulty = "beginner";
let solutionBoard = [];
let puzzleBoard = [];
let playerBoard = [];
let mistakes = 0;

function createEmptyBoard() {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

function shuffle(values) {
  const clone = [...values];
  for (let index = clone.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [clone[index], clone[swapIndex]] = [clone[swapIndex], clone[index]];
  }
  return clone;
}

function isValidPlacement(board, row, col, value) {
  for (let index = 0; index < 9; index += 1) {
    if (board[row][index] === value || board[index][col] === value) {
      return false;
    }
  }

  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;

  for (let r = startRow; r < startRow + 3; r += 1) {
    for (let c = startCol; c < startCol + 3; c += 1) {
      if (board[r][c] === value) {
        return false;
      }
    }
  }

  return true;
}

function fillBoard(board) {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (board[row][col] === 0) {
        for (const value of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
          if (isValidPlacement(board, row, col, value)) {
            board[row][col] = value;
            if (fillBoard(board)) {
              return true;
            }
            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function copyBoard(board) {
  return board.map((row) => [...row]);
}

function buildPuzzle(solution, blanks) {
  const puzzle = copyBoard(solution);
  const positions = shuffle(Array.from({ length: 81 }, (_, index) => index));

  for (let index = 0; index < blanks; index += 1) {
    const position = positions[index];
    const row = Math.floor(position / 9);
    const col = position % 9;
    puzzle[row][col] = 0;
  }

  return puzzle;
}

function getCompletionCount(board) {
  return board.flat().filter(Boolean).length;
}

function setMessage(text, tone = "default") {
  messageElement.textContent = text;
  messageElement.style.color =
    tone === "error" ? "var(--danger)" :
    tone === "success" ? "var(--success)" :
    "var(--text-soft)";
}

function updateStats() {
  const label = currentDifficulty.charAt(0).toUpperCase() + currentDifficulty.slice(1);
  difficultyLabel.textContent = label;
  mistakeCountElement.textContent = String(mistakes);
  completionLabel.textContent = `${getCompletionCount(playerBoard)} / 81`;
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "numeric";
      input.maxLength = 1;
      input.className = "cell";
      input.dataset.row = String(row);
      input.dataset.col = String(col);

      const isAltBox = (Math.floor(row / 3) + Math.floor(col / 3)) % 2 === 1;
      if (isAltBox) {
        input.dataset.boxAlt = "true";
      }

      if ((col + 1) % 3 === 0 && col !== 8) {
        input.classList.add("thick-right");
      }

      if ((row + 1) % 3 === 0 && row !== 8) {
        input.classList.add("thick-bottom");
      }

      const value = playerBoard[row][col];
      if (value !== 0) {
        input.value = String(value);
      }

      if (puzzleBoard[row][col] !== 0) {
        input.readOnly = true;
        input.classList.add("prefilled");
      } else {
        input.addEventListener("input", handleCellInput);
        input.addEventListener("focus", () => highlightRelated(row, col));
        input.addEventListener("blur", clearHighlights);
      }

      boardElement.appendChild(input);
    }
  }

  updateStats();
}

function highlightRelated(activeRow, activeCol) {
  document.querySelectorAll(".cell").forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const sameBox =
      Math.floor(row / 3) === Math.floor(activeRow / 3) &&
      Math.floor(col / 3) === Math.floor(activeCol / 3);

    if (row === activeRow || col === activeCol || sameBox) {
      cell.style.backgroundColor = "rgba(255, 184, 77, 0.12)";
    }
  });
}

function clearHighlights() {
  document.querySelectorAll(".cell").forEach((cell) => {
    cell.style.backgroundColor = "";
  });
}

function handleCellInput(event) {
  const input = event.target;
  const row = Number(input.dataset.row);
  const col = Number(input.dataset.col);
  const rawValue = input.value.replace(/[^1-9]/g, "");

  input.value = rawValue;
  input.classList.remove("invalid", "correct");

  if (!rawValue) {
    playerBoard[row][col] = 0;
    setMessage("Cell cleared. Keep going.");
    updateStats();
    return;
  }

  const value = Number(rawValue);
  playerBoard[row][col] = value;

  if (value !== solutionBoard[row][col]) {
    mistakes += 1;
    input.classList.add("invalid");
    setMessage("That number does not fit here. Try another one.", "error");
  } else {
    input.classList.add("correct");
    setMessage("Nice move. That value is correct.", "success");
  }

  updateStats();
  checkWinState();
}

function checkBoard() {
  let invalidCells = 0;

  document.querySelectorAll(".cell").forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const value = playerBoard[row][col];
    cell.classList.remove("invalid", "correct");

    if (value === 0 || puzzleBoard[row][col] !== 0) {
      return;
    }

    if (value === solutionBoard[row][col]) {
      cell.classList.add("correct");
    } else {
      cell.classList.add("invalid");
      invalidCells += 1;
    }
  });

  if (invalidCells === 0) {
    setMessage("Board check passed. Everything entered so far looks good.", "success");
  } else {
    setMessage(`${invalidCells} cell${invalidCells > 1 ? "s are" : " is"} incorrect.`, "error");
  }
}

function checkWinState() {
  const complete = playerBoard.every((row) => row.every((value) => value !== 0));
  const matchesSolution = complete && playerBoard.every((row, rowIndex) =>
    row.every((value, colIndex) => value === solutionBoard[rowIndex][colIndex])
  );

  if (matchesSolution) {
    setMessage("Puzzle solved. You completed the 3D Sudoku board.", "success");
  }
}

function generateGame(difficulty) {
  currentDifficulty = difficulty;
  mistakes = 0;
  solutionBoard = createEmptyBoard();
  fillBoard(solutionBoard);
  puzzleBoard = buildPuzzle(solutionBoard, difficultyMap[difficulty]);
  playerBoard = copyBoard(puzzleBoard);
  renderBoard();
  setMessage(`New ${difficulty} puzzle ready.`);
}

function solveGame() {
  playerBoard = copyBoard(solutionBoard);
  renderBoard();
  setMessage("Solution revealed.", "success");
}

function resetGame() {
  mistakes = 0;
  playerBoard = copyBoard(puzzleBoard);
  renderBoard();
  setMessage("Board reset to the original puzzle.");
}

difficultyButtons.forEach((button) => {
  button.addEventListener("click", () => {
    difficultyButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    generateGame(button.dataset.difficulty);
  });
});

newGameButton.addEventListener("click", () => generateGame(currentDifficulty));
checkButton.addEventListener("click", checkBoard);
solveButton.addEventListener("click", solveGame);
resetButton.addEventListener("click", resetGame);

generateGame(currentDifficulty);
