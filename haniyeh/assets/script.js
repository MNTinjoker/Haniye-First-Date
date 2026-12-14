(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const steps = ['step-welcome', 'step-hub', 'step-place', 'step-date', 'step-review', 'step-game', 'step-notes'];
  const state = {
    placeType: '',
    choiceKey: '',
    choiceLabel: '',
    date: null,
    time: '',
    viewYear: 0,
    viewMonth: 0,
    saving: false
  };

  const menus = {
    restaurant: {
      title: 'دلت چی می‌خواد؟',
      kicker: 'منوی خوشمزه‌ی رستوران',
      hint: 'یکی از این خوشمزه‌ها رو انتخاب کن؛ یا بذار شانس برامون انتخاب کنه.',
      options: [
        { key: 'pasta', label: 'پاستا آلفردو', icon: '🍝', note: 'خامه‌ای و خوشمزه' },
        { key: 'pizza', label: 'پیتزا', icon: '🍕', note: 'یه انتخاب همیشگی' },
        { key: 'burger', label: 'برگر', icon: '🍔', note: 'خوشمزه و پرطرفدار' },
        { key: 'kebab', label: 'کباب', icon: '🍢', note: 'یه غذای ایرانی' },
        { key: 'sushi', label: 'سوشی', icon: '🍣', note: 'یه تجربه‌ی متفاوت' },
        { key: 'steak', label: 'استیک', icon: '🥩', note: 'برای یه قرار خاص' }
      ]
    },
    cafe: {
      title: 'چی بنوشیم؟',
      kicker: 'منوی نوشیدنی کافه',
      hint: 'نوشیدنی موردعلاقه‌ات رو انتخاب کن؛ انتخاب شانسی هم هست!',
      options: [
        { key: 'latte', label: 'لاته', icon: '☕', note: 'ملایم و دوست‌داشتنی' },
        { key: 'iced-latte', label: 'آیس لاته', icon: '🧊', note: 'خنک و دلچسب' },
        { key: 'cappuccino', label: 'کاپوچینو', icon: '☕', note: 'با فوم شیر' },
        { key: 'mocha', label: 'موکا', icon: '🍫', note: 'قهوه و شکلات' },
        { key: 'hot-chocolate', label: 'هات چاکلت', icon: '🤎', note: 'گرم و شیرین' },
        { key: 'masala-tea', label: 'چای ماسالا', icon: '🫖', note: 'خوش‌عطر و ادویه‌ای' }
      ]
    }
  };

  const monthNames = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ];
  const weekdayNames = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  const persianFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
    year: 'numeric', month: 'numeric', day: 'numeric'
  });

  function faNumber(value) {
    return String(value).replace(/[0-9]/g, (digit) => persianDigits[Number(digit)]);
  }

  function getPersianParts(date) {
    const parts = persianFormatter.formatToParts(date);
    const value = (type) => Number(parts.find((part) => part.type === type).value);
    return { year: value('year'), month: value('month'), day: value('day') };
  }

  function dateKey(value) {
    return value.year * 10000 + value.month * 100 + value.day;
  }

  function formatJalali(value) {
    return faNumber(value.year) + '/' + faNumber(String(value.month).padStart(2, '0')) + '/' + faNumber(String(value.day).padStart(2, '0'));
  }

  function monthDates(year, month) {
    const dates = [];
    const start = new Date(year + 621, 2, 18, 12, 0, 0);
    const end = new Date(year + 622, 2, 25, 12, 0, 0);
    for (const cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
      const current = new Date(cursor);
      const parts = getPersianParts(current);
      if (parts.year === year && parts.month === month) dates.push(current);
    }
    return dates;
  }

  function currentPersianMonth() {
    return getPersianParts(new Date());
  }

  function showStep(id) {
    const target = $(id);
    if (!target) return;

    steps.forEach((stepId) => {
      const element = $(stepId);
      const isActive = stepId === id;
      element.hidden = !isActive;
      element.classList.toggle('active', isActive);
      if (isActive) {
        element.classList.remove('page-enter');
        void element.offsetWidth;
        element.classList.add('page-enter');
      } else {
        element.classList.remove('page-enter');
      }
    });

    const card = document.querySelector('.invitation');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => { toast.textContent = ''; }, 3000);
  }

  function choosePlace(placeType) {
    state.placeType = placeType;
    state.choiceKey = '';
    state.choiceLabel = '';
    document.querySelectorAll('[data-place]').forEach((button) => {
      const selected = button.dataset.place === placeType;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });

    const menu = menus[placeType];
    $('menu-panel').hidden = false;
    $('menu-kicker').textContent = menu.kicker;
    $('menu-title').textContent = menu.title;
    $('menu-hint').textContent = menu.hint;
    $('menu-grid').replaceChildren();

    menu.options.forEach((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice-card';
      button.dataset.choice = option.key;
      button.setAttribute('aria-pressed', 'false');

      const icon = document.createElement('span');
      icon.className = 'choice-emoji';
      icon.textContent = option.icon;
      const title = document.createElement('span');
      title.className = 'choice-title';
      title.textContent = option.label;
      const note = document.createElement('span');
      note.className = 'choice-caption';
      note.textContent = option.note;
      button.append(icon, title, note);
      button.addEventListener('click', () => chooseMenu(option));
      $('menu-grid').append(button);
    });

    $('selected-hint').textContent = 'هنوز چیزی انتخاب نکردی.';
    $('to-date-button').disabled = true;
    $('menu-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function chooseMenu(option) {
    state.choiceKey = option.key;
    state.choiceLabel = option.label;
    document.querySelectorAll('[data-choice]').forEach((button) => {
      const selected = button.dataset.choice === option.key;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $('selected-hint').textContent = 'انتخاب تو: ' + option.icon + ' ' + option.label;
    $('to-date-button').disabled = false;
  }

  function randomMenuChoice() {
    if (!state.placeType) return;
    const options = menus[state.placeType].options;
    const candidates = options.filter((option) => option.key !== state.choiceKey);
    const pool = candidates.length ? candidates : options;
    const option = pool[Math.floor(Math.random() * pool.length)];
    chooseMenu(option);
    showToast('شانس برامون انتخاب کرد: ' + option.label + ' ✨');
  }

  function renderCalendar() {
    const parts = currentPersianMonth();
    const monthStartKey = state.viewYear * 100 + state.viewMonth;
    const currentMonthKey = parts.year * 100 + parts.month;
    $('prev-month').disabled = monthStartKey <= currentMonthKey;
    $('next-month').disabled = monthStartKey >= (parts.year + 1) * 100 + parts.month;
    $('calendar-month').textContent = monthNames[state.viewMonth - 1] + ' ' + faNumber(state.viewYear);

    const dates = monthDates(state.viewYear, state.viewMonth);
    const grid = $('calendar-days');
    grid.replaceChildren();
    if (!dates.length) {
      const fallback = document.createElement('p');
      fallback.className = 'calendar-error';
      fallback.textContent = 'بارگذاری تقویم ممکن نشد. مرورگرت رو به‌روز کن.';
      grid.append(fallback);
      return;
    }

    const offset = (dates[0].getDay() + 1) % 7;
    for (let index = 0; index < offset; index += 1) {
      const empty = document.createElement('span');
      empty.className = 'day-empty';
      empty.setAttribute('aria-hidden', 'true');
      grid.append(empty);
    }

    const today = currentPersianMonth();
    dates.forEach((date) => {
      const value = getPersianParts(date);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'day-button';
      button.textContent = faNumber(value.day);
      button.setAttribute('aria-label', faNumber(value.day) + ' ' + monthNames[value.month - 1] + ' ' + faNumber(value.year));
      const isToday = dateKey(value) === dateKey(today);
      const isSelected = state.date && dateKey(value) === dateKey(state.date);
      const isPast = dateKey(value) < dateKey(today);
      if (isToday) button.classList.add('today');
      if (isSelected) {
        button.classList.add('selected');
        button.setAttribute('aria-pressed', 'true');
      } else {
        button.setAttribute('aria-pressed', 'false');
      }
      button.disabled = isPast;
      button.addEventListener('click', () => {
        state.date = value;
        $('selected-date-label').textContent = formatJalali(value);
        $('to-review-button').disabled = !state.time;
        renderCalendar();
      });
      grid.append(button);
    });
  }

  function shiftMonth(amount) {
    let month = state.viewMonth + amount;
    let year = state.viewYear;
    while (month < 1) { month = 12; year -= 1; }
    while (month > 12) { month = 1; year += 1; }
    state.viewYear = year;
    state.viewMonth = month;
    renderCalendar();
  }

  function buildTimeOptions() {
    const container = $('time-options');
    container.replaceChildren();
    for (let hour = 12; hour <= 22; hour += 1) {
      [0, 30].forEach((minute) => {
        const value = String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'time-option';
        button.textContent = faNumber(value);
        const selected = value === state.time;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
        button.addEventListener('click', () => {
          state.time = value;
          $('selected-time-label').textContent = faNumber(value);
          container.querySelectorAll('.time-option').forEach((item) => {
            const selected = item === button;
            item.classList.toggle('selected', selected);
            item.setAttribute('aria-pressed', String(selected));
          });
          $('to-review-button').disabled = !state.date;
        });
        container.append(button);
      });
    }
  }

  function openDateStep() {
    const current = state.date || currentPersianMonth();
    state.viewYear = current.year;
    state.viewMonth = current.month;
    renderCalendar();
    $('selected-date-label').textContent = state.date
      ? formatJalali(state.date)
      : 'هنوز انتخاب نشده';
    $('selected-time-label').textContent = state.time
      ? faNumber(state.time)
      : 'یک ساعت انتخاب کن';
    buildTimeOptions();
    $('to-review-button').disabled = !(state.date && state.time);
    showStep('step-date');
  }

  function showReview() {
    const cafe = state.placeType === 'cafe';
    const selectedOption = menus[state.placeType].options.find(
      (option) => option.key === state.choiceKey
    );
    $('summary-place').textContent = cafe ? 'کافه' : 'رستوران';
    $('summary-item-icon').textContent = selectedOption ? selectedOption.icon : (cafe ? '☕' : '🍽️');
    $('summary-item-label').textContent = cafe ? 'نوشیدنی انتخابی' : 'غذای انتخابی';
    $('summary-item').textContent = state.choiceLabel;
    $('summary-date').textContent = formatJalali(state.date);
    $('summary-time').textContent = faNumber(state.time);
    $('save-note').hidden = false;
    $('save-note').textContent = 'با زدن دکمه‌ی ثبت، انتخاب‌هات برای من ذخیره می‌شن.';
    $('save-note').className = 'save-note';
    $('save-button').disabled = false;
    $('save-button').textContent = 'ثبت انتخاب‌ها 💌';
    $('final-message').hidden = true;
    $('summary-card').hidden = false;
    $('save-button').hidden = false;
    showStep('step-review');
  }

  function buildSubmission() {
    return {
      name: 'حانیه',
      placeType: state.placeType,
      placeLabel: state.placeType === 'cafe' ? 'کافه' : 'رستوران',
      choiceKey: state.choiceKey,
      choiceLabel: state.choiceLabel,
      dateJalali: String(state.date.year) + '/' + String(state.date.month).padStart(2, '0') + '/' + String(state.date.day).padStart(2, '0'),
      time: state.time,
      pageUrl: window.location.href
    };
  }

  async function saveSelection() {
    if (state.saving) return;
    const payload = buildSubmission();
    const config = window.HANIYEH_CONFIG || {};
    const endpoint = typeof config.GOOGLE_APPS_SCRIPT_URL === 'string'
      ? config.GOOGLE_APPS_SCRIPT_URL.trim()
      : '';

    if (!endpoint || endpoint.indexOf('PASTE_YOUR') !== -1) {
      try {
        localStorage.setItem('haniyeh-pending-invitation', JSON.stringify(payload));
      } catch (error) {
        // Private browsing can block local storage; the page still keeps the current selections in memory.
      }
      $('save-note').className = 'save-note warning';
      $('save-note').textContent = 'انتخاب‌هات آماده‌ست، اما اتصال Google Sheets هنوز تنظیم نشده. فعلاً پیش‌نویس روی همین دستگاه نگه داشته شد؛ برای ذخیره‌ی نهایی باید آدرس Web App گوگل در assets/config.js قرار بگیره.';
      showToast('اتصال ذخیره‌سازی گوگل هنوز تنظیم نشده.');
      return;
    }

    state.saving = true;
    $('save-button').disabled = true;
    $('save-button').textContent = 'در حال ثبت…';
    $('save-note').className = 'save-note';
    $('save-note').textContent = 'دارم انتخاب‌هات رو به Google Sheets می‌فرستم…';

    try {
      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      try { localStorage.removeItem('haniyeh-pending-invitation'); } catch (error) {}
      $('summary-card').hidden = true;
      $('save-button').hidden = true;
      $('save-note').hidden = true;
      $('final-message').hidden = false;
      showToast('به امید دیدار زودتر! ♥');
      createHearts(18);
    } catch (error) {
      $('save-note').className = 'save-note error';
      $('save-note').textContent = 'ارسال انجام نشد. اتصال اینترنت و آدرس اسکریپت گوگل رو بررسی کن و دوباره امتحان کن.';
      $('save-button').disabled = false;
      $('save-button').textContent = 'تلاش دوباره';
    } finally {
      state.saving = false;
    }
  }


  const gameQuestions = [
    {
      question: 'برای شروع قرار، کدوم حال‌وهوا رو بیشتر دوست داری؟',
      options: ['یه کافه‌ی دنج و آروم ☕', 'یه قدم‌زدن و گپ زدن 🌙']
    },
    {
      question: 'موسیقی قرارمون چه مدلی باشه؟',
      options: ['آهنگ‌های آروم و ملایم 🎶', 'یه پلی‌لیست شاد و پرانرژی 🎧']
    },
    {
      question: 'اگه نوبت دسر بشه، انتخابت چیه؟',
      options: ['چیزکیک و دسرهای لطیف 🍰', 'شکلات؛ هرچی شکلاتی‌تر بهتر 🍫']
    },
    {
      question: 'کدوم زمان برای یه قرار قشنگ‌تره؟',
      options: ['عصر، قبل از غروب 🌇', 'شب، زیر نور چراغ‌ها ✨']
    },
    {
      question: 'آخر قرار یه یادگاری کوچولو داشته باشیم؟',
      options: ['یه عکس دونفره‌ی ساده 📸', 'یه خاطره که فقط خودمون یادمون بمونه 💫']
    }
  ];
  const notes = [
    'از آشنایی با تو حس خوبی دارم و خوشحالم که قراره بیشتر همدیگه رو بشناسیم.',
    'قرار نیست همه‌چیز از قبل معلوم باشه؛ همین که کنار هم راحت باشیم، خودش شروع قشنگیه.',
    'دوست دارم از اون قرارهایی باشه که بعدش با لبخند یادش کنیم.',
    'مشتاقم بیشتر از سلیقه‌ها، فکرها و چیزهایی که خوشحالت می‌کنن بدونم.',
    'امیدوارم کنار هم کلی حرف برای گفتن و دلیل کوچیک برای خندیدن داشته باشیم.',
    'به نظرم بهترین آشنایی‌ها اون‌هایی‌ان که توشون می‌شه خودِ واقعی‌مون باشیم.',
    'خوشحالم که فرصت داریم یه خاطره‌ی تازه رو از همین‌جا شروع کنیم.'
  ];
  let gameRound = 0;
  let gameAnswers = [];
  let lastNoteIndex = -1;

  function renderGameQuestion() {
    const question = gameQuestions[gameRound];
    if (!question) {
      finishGame();
      return;
    }

    const counter = $('game-counter');
    const questionElement = $('game-question');
    const optionsContainer = $('game-options');
    const progress = document.querySelector('.game-progress');
    const progressFill = $('game-progress-fill');

    counter.textContent = faNumber(`انتخاب ${gameRound + 1} از ${gameQuestions.length}`);
    questionElement.textContent = question.question;
    optionsContainer.replaceChildren();

    const completed = gameRound;
    const percent = (completed / gameQuestions.length) * 100;
    progressFill.style.width = percent + '%';
    progress.setAttribute('aria-valuenow', String(completed));

    question.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'game-choice';
      button.textContent = option;
      button.addEventListener('click', () => selectGameAnswer(index));
      optionsContainer.append(button);
    });
  }

  function finishGame() {
    $('game-stage').hidden = true;
    $('game-result').hidden = false;

    const progress = document.querySelector('.game-progress');
    progress.setAttribute('aria-valuenow', String(gameQuestions.length));
    $('game-progress-fill').style.width = '100%';
    $('game-counter').textContent = faNumber(`تمام شد؛ ${gameQuestions.length} انتخاب`);

    const summary = $('game-summary');
    summary.replaceChildren();

    gameAnswers.forEach((answer) => {
      const item = document.createElement('li');
      const question = document.createElement('span');
      const choice = document.createElement('strong');

      question.className = 'game-summary-question';
      question.textContent = answer.question;
      choice.textContent = answer.choice;

      item.append(question, choice);
      summary.append(item);
    });
  }

  function selectGameAnswer(optionIndex) {
    const question = gameQuestions[gameRound];
    if (!question || !question.options[optionIndex]) return;

    gameAnswers.push({
      question: question.question,
      choice: question.options[optionIndex]
    });
    gameRound += 1;

    if (gameRound >= gameQuestions.length) {
      finishGame();
      return;
    }

    renderGameQuestion();
  }

  function startGame() {
    gameRound = 0;
    gameAnswers = [];
    $('game-result').hidden = true;
    $('game-stage').hidden = false;
    renderGameQuestion();
  }

  function showNextNote() {
    const featuredNote = $('featured-note');
    if (!featuredNote || notes.length === 0) return;

    let nextIndex = Math.floor(Math.random() * notes.length);
    if (notes.length > 1 && nextIndex === lastNoteIndex) {
      nextIndex = (nextIndex + 1 + Math.floor(Math.random() * (notes.length - 1))) % notes.length;
    }

    lastNoteIndex = nextIndex;
    featuredNote.textContent = notes[nextIndex];
  }

  function showExtrasHub() {
    showStep('step-hub');
  }

  function openExtraPage(page) {
    if (page === 'planner') {
      showStep('step-place');
      return;
    }
    if (page === 'game') {
      startGame();
      showStep('step-game');
      return;
    }
    if (page === 'notes') {
      showNextNote();
      showStep('step-notes');
    }
  }

  function moveNoButton(event) {
    if (event) event.preventDefault();
    const area = $('answer-area');
    const button = $('no-button');
    const maxLeft = Math.max(8, area.clientWidth - button.offsetWidth - 8);
    const minTop = 67;
    const maxTop = Math.max(minTop, area.clientHeight - button.offsetHeight - 4);
    const nextLeft = 4 + Math.random() * Math.max(1, maxLeft - 4);
    const nextTop = minTop + Math.random() * Math.max(1, maxTop - minTop);
    button.style.left = nextLeft + 'px';
    button.style.top = nextTop + 'px';
  }

  function createHearts(amount) {
    const layer = $('floating-hearts');
    for (let index = 0; index < amount; index += 1) {
      const heart = document.createElement('span');
      heart.className = 'floating-heart';
      heart.textContent = Math.random() > .5 ? '♥' : '♡';
      heart.style.left = (Math.random() * 100) + 'vw';
      heart.style.animationDuration = (4 + Math.random() * 4) + 's';
      heart.style.animationDelay = (Math.random() * 1.5) + 's';
      heart.style.fontSize = (10 + Math.random() * 14) + 'px';
      layer.append(heart);
      window.setTimeout(() => heart.remove(), 9000);
    }
  }

  $('yes-button').addEventListener('click', () => showStep('step-hub'));
  $('no-button').addEventListener('pointerenter', moveNoButton);
  $('no-button').addEventListener('pointerdown', moveNoButton);
  $('no-button').addEventListener('touchstart', moveNoButton, { passive: false });
  $('no-button').addEventListener('click', (event) => { event.preventDefault(); moveNoButton(event); });
  $('no-button').addEventListener('keydown', (event) => { event.preventDefault(); moveNoButton(event); });

  document.querySelectorAll('[data-place]').forEach((button) => {
    button.addEventListener('click', () => choosePlace(button.dataset.place));
  });
  $('surprise-button').addEventListener('click', randomMenuChoice);
  $('to-date-button').addEventListener('click', openDateStep);
  $('prev-month').addEventListener('click', () => shiftMonth(-1));
  $('next-month').addEventListener('click', () => shiftMonth(1));
  $('to-review-button').addEventListener('click', showReview);
  $('save-button').addEventListener('click', saveSelection);

  document.querySelectorAll('[data-edit]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.edit;
      if (target === 'place' || target === 'item') {
        showStep('step-place');
      } else if (target === 'date' || target === 'time') {
        openDateStep();
      }
    });
  });

  const backTargets = {
    welcome: 'step-welcome',
    hub: 'step-hub',
    place: 'step-place',
    date: 'step-date'
  };
  document.querySelectorAll('[data-back]').forEach((button) => {
    button.addEventListener('click', () => showStep(backTargets[button.dataset.back] || 'step-hub'));
  });


  document.querySelectorAll('[data-extra-open]').forEach((button) => {
    button.addEventListener('click', () => openExtraPage(button.dataset.extraOpen));
  });
  $('next-note-button').addEventListener('click', showNextNote);
  document.querySelector('[data-game-restart]').addEventListener('click', startGame);

  if (typeof Intl.DateTimeFormat.prototype.formatToParts !== 'function') {
    $('selected-date-label').textContent = 'مرورگر از تقویم شمسی پشتیبانی نمی‌کند';
    $('to-review-button').disabled = true;
  }
})();