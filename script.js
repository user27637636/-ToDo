// にゃんこToDo：タスクの追加・完了・削除・保存・カレンダー表示
const STORAGE_KEY = 'class-todo-items-v1';
const FISH_STORAGE_KEY = 'class-todo-fish-count-v1';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const subjectInput = document.getElementById('subject-input');
const dueInput = document.getElementById('due-input');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');
const subjectFilter = document.getElementById('subject-filter');
const catMessage = document.getElementById('cat-message');
const catMascot = document.getElementById('cat-mascot');
const fishCountElement = document.getElementById('fish-count');
const remainingCount = document.getElementById('remaining-count');
const completedCount = document.getElementById('completed-count');
const listView = document.getElementById('list-view');
const calendarView = document.getElementById('calendar-view');
const calendarMonth = document.getElementById('calendar-month');
const calendarDays = document.getElementById('calendar-days');
const selectedDateTitle = document.getElementById('selected-date-title');
const dayTaskList = document.getElementById('day-task-list');
const dayEmptyMessage = document.getElementById('day-empty-message');

let todos = loadTodos();

let fishCount = Number(localStorage.getItem(FISH_STORAGE_KEY));

if (!Number.isFinite(fishCount) || fishCount < 0) {
  fishCount = todos.filter(todo => todo.completed).length;
  localStorage.setItem(FISH_STORAGE_KEY, String(fishCount));
}

let calendarDate = new Date();
calendarDate = new Date(
  calendarDate.getFullYear(),
  calendarDate.getMonth(),
  1
);

let selectedDate = dateToString(new Date());

render();
renderCalendar();

// タスク追加
form.addEventListener('submit', event => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  todos.push({
    id: createId(),
    text,
    subject: subjectInput.value,
    dueDate: dueInput.value,
    completed: false
  });

  input.value = '';

  catMessage.textContent =
    'タスクを追加したね！えらい！いっしょにがんばろう！';

  animateCat();
  saveAndRender();
  input.focus();
});

// 教科の絞り込み
subjectFilter.addEventListener('change', render);

// 一覧・カレンダー切り替え
document.querySelectorAll('.view-button').forEach(button => {
  button.addEventListener('click', () => {
    const showCalendar = button.dataset.view === 'calendar';

    listView.hidden = showCalendar;
    calendarView.hidden = !showCalendar;

    document.querySelectorAll('.view-button').forEach(item => {
      const active = item === button;

      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });

    if (showCalendar) renderCalendar();
  });
});

// 前の月
document.getElementById('prev-month').addEventListener('click', () => {
  calendarDate.setMonth(calendarDate.getMonth() - 1);
  renderCalendar();
});

// 次の月
document.getElementById('next-month').addEventListener('click', () => {
  calendarDate.setMonth(calendarDate.getMonth() + 1);
  renderCalendar();
});

// IDを作る
function createId() {
  return (
    crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`
  );
}

// 日付を文字列にする
function dateToString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// 保存したタスクを読み込む
function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(stored)) return [];

    // 以前のToDoデータもそのまま読み込み、
    // 教科・期日を補います。
    return stored.map(todo => ({
      ...todo,
      subject: todo.subject || 'その他',
      dueDate: todo.dueDate || '',
      completed: Boolean(todo.completed)
    }));

  } catch {
    return [];
  }
}

// 保存して画面を更新
function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));

  render();
  renderCalendar();
}

// 日付表示
function formatDate(dateString) {
  if (!dateString) return '期日なし';

  const date = new Date(`${dateString}T00:00:00`);

  return `${date.getMonth() + 1}/${date.getDate()}`;
}

// 期日による状態判定
function getDueState(todo) {
  if (!todo.dueDate || todo.completed) return '';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(`${todo.dueDate}T00:00:00`);

  const diff = Math.round(
    (due - today) / 86400000
  );

  if (diff < 0) return 'overdue';
  if (diff <= 3) return 'soon';

  return '';
}

// 一覧の表示
function render() {
  list.replaceChildren();

  const filteredTodos = todos.filter(todo =>
    subjectFilter.value === 'すべて' ||
    todo.subject === subjectFilter.value
  );

  const remaining = todos.filter(todo => !todo.completed).length;
  const completed = todos.filter(todo => todo.completed).length;

  remainingCount.textContent = remaining;
  completedCount.textContent = completed;

  // 未完了を先にし、期日が近い順に並べる
  filteredTodos.sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;

    return a.dueDate.localeCompare(b.dueDate);
  });

  for (const todo of filteredTodos) {
    const item = document.createElement('li');

    const dueState = getDueState(todo);

    item.className =
      `todo-item ${todo.completed ? 'completed' : ''} ${dueState}`;

    // 完了チェック
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.checked = todo.completed;
    check.className = 'task-check';

    check.setAttribute(
      'aria-label',
      `${todo.text}を完了にする`
    );

    check.addEventListener('change', () => {
      todo.completed = check.checked;

      if (todo.completed) {
        fishCount += 1;

        localStorage.setItem(
          FISH_STORAGE_KEY,
          String(fishCount)
        );

        fishCountElement.textContent = fishCount;

        catMessage.textContent =
          'やったー！タスク完了！ごほうびのおさかなをいただきます♪';

        animateCat(true);

      } else {
        fishCount = Math.max(0, fishCount - 1);

        localStorage.setItem(
          FISH_STORAGE_KEY,
          String(fishCount)
        );

        fishCountElement.textContent = fishCount;

        catMessage.textContent =
          'もう一度チャレンジ！ぼくが応援しているよ。';
      }

      saveAndRender();
    });

    // タスクの内容
    const content = document.createElement('div');
    content.className = 'task-content';

    const title = document.createElement('span');
    title.className = 'todo-text';
    title.textContent = todo.text;

    // 教科・期日の表示
    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const subject = document.createElement('span');
    subject.className =
      `subject-tag subject-${safeClass(todo.subject)}`;

    subject.textContent = todo.subject || 'その他';

    meta.append(subject);

    const due = document.createElement('span');
    due.className = 'due-label';

    due.textContent = todo.dueDate
      ? `期日 ${formatDate(todo.dueDate)}`
      : '期日なし';

    if (dueState === 'overdue') {
      due.textContent += ' ・期限切れ';
    }

    if (dueState === 'soon') {
      due.textContent += ' ・期日間近';
    }

    meta.append(due);
    content.append(title, meta);

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.setAttribute(
      'aria-label',
      `${todo.text}を削除`
    );

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(item => item.id !== todo.id);

      catMessage.textContent =
        'タスクを整理したね。次もお手伝いするよ！';

      saveAndRender();
    });

    item.append(check, content, deleteButton);
    list.append(item);
  }

  emptyMessage.hidden = filteredTodos.length > 0;
  fishCountElement.textContent = fishCount;
}

// CSS用の教科名
function safeClass(value) {
  return String(value || 'その他').replace(
    /[^\wぁ-んァ-ヶ一-龠]/g,
    ''
  );
}

// 猫のアニメーション
function animateCat(isCelebrate = false) {
  catMascot.classList.remove('bounce', 'celebrate');

  void catMascot.offsetWidth;

  catMascot.classList.add(
    isCelebrate ? 'celebrate' : 'bounce'
  );
}

// カレンダーを表示
function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  calendarMonth.textContent =
    `${year}年 ${month + 1}月`;

  calendarDays.replaceChildren();

  const firstDay = new Date(year, month, 1).getDay();

  const daysInMonth = new Date(
    year,
    month + 1,
    0
  ).getDate();

  // 月初までの空白
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement('span');

    blank.className = 'calendar-blank';
    calendarDays.append(blank);
  }

  // 日付を作成
  for (let day = 1; day <= daysInMonth; day++) {
    const dateString = dateToString(
      new Date(year, month, day)
    );

    const dayTodos = todos.filter(todo =>
      todo.dueDate === dateString && !todo.completed
    );

    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'calendar-day';

    if (dateString === dateToString(new Date())) {
      button.classList.add('today');
    }

    if (dateString === selectedDate) {
      button.classList.add('selected');
    }

    button.setAttribute(
      'aria-label',
      `${month + 1}月${day}日、未完了タスク${dayTodos.length}件`
    );

    const number = document.createElement('span');
    number.textContent = day;

    button.append(number);

    if (dayTodos.length) {
      const marker = document.createElement('small');
      marker.textContent = `${dayTodos.length}件`;

      button.append(marker);
    }

    button.addEventListener('click', () => {
      selectedDate = dateString;
      renderCalendar();
    });

    calendarDays.append(button);
  }

  renderSelectedDay();
}

// 選択した日のタスク
function renderSelectedDay() {
  dayTaskList.replaceChildren();

  const date = new Date(
    `${selectedDate}T00:00:00`
  );

  selectedDateTitle.textContent =
    `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日のタスク`;

  const dayTodos = todos.filter(
    todo => todo.dueDate === selectedDate
  );

  for (const todo of dayTodos) {
    const item = document.createElement('li');

    item.className = todo.completed
      ? 'day-task completed'
      : 'day-task';

    item.textContent =
      `${todo.completed ? '✓' : '○'} ${todo.subject}：${todo.text}`;

    dayTaskList.append(item);
  }

  dayEmptyMessage.hidden = dayTodos.length > 0;
}