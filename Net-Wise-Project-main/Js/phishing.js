(function () {
  'use strict';

  /* ------------------------------------------------
     Quiz Data — 14 questions from the content brief
     ------------------------------------------------ */
  var QUESTIONS = [
    {
      question: 'You receive a phone call from someone claiming to be from the HMRC. The caller says legal action will be taken against you for failing to pay taxes. They immediately ask for your National Insurance Number and payment information.',
      options: [
        'Yes, this is likely a phishing attempt',
        'No, this is a normal call from the HMRC',
        'It is safe to give your information if they sound professional',
        'It is safe if they know your name'
      ],
      correctIndex: 0
    },
    {
      question: 'You receive an email from a friend with a link to an article they recently told you about. The URL points to a well-known and legitimate publication.',
      options: [
        'Yes, it is a social engineering attempt',
        'No, it is likely safe if it matches what your friend told you about',
        'Yes, all links in emails are dangerous',
        'It is safe to share your password after clicking the link'
      ],
      correctIndex: 1
    },
    {
      question: 'You receive a text message saying you are eligible for a safe driving bonus from your auto insurance company. The message addresses you by name and includes a link to claim your bonus. However, the URL does not match your insurance company\u2019s name.',
      options: [
        'Yes, this is likely a social engineering attempt',
        'No, it is safe because it uses your name',
        'No, insurance companies always send bonus links by text',
        'It is safe to click the link if the message looks professional'
      ],
      correctIndex: 0
    },
    {
      question: 'What is phishing?',
      options: [
        'A method hackers use to protect user accounts',
        'A type of fraud where attackers impersonate legitimate organisations to steal personal information',
        'A software update that improves security',
        'A secure way to share passwords online'
      ],
      correctIndex: 1
    },
    {
      question: 'Which of the following can be done to help prevent phishing attacks?',
      options: [
        'Click on links from unknown senders',
        'Share your password if the email looks official',
        'Verify the sender and avoid clicking suspicious links',
        'Ignore security warnings from your browser'
      ],
      correctIndex: 2
    },
    {
      question: 'What is social engineering?',
      options: [
        'A way to fix computer problems',
        'A trick attackers use to fool people into giving private information',
        'A software security tool',
        'A safe way to share passwords'
      ],
      correctIndex: 1
    },
    {
      question: 'What should you do if you think an email is fake?',
      options: [
        'Click the link to check',
        'Reply with your details',
        'Report it to report@phishing.gov.uk and delete it',
        'Forward it to friends'
      ],
      correctIndex: 2
    },
    {
      question: 'Which message is most likely a phishing attempt?',
      options: [
        '\u201CYour account will be closed today! Click now!\u201D',
        '\u201CMeeting tomorrow at 10 am.\u201D',
        '\u201CHere is the document you requested.\u201D',
        '\u201CHappy Birthday!\u201D'
      ],
      correctIndex: 0
    },
    {
      question: 'What is smishing?',
      options: [
        'A computer virus',
        'Phishing through phone calls',
        'Phishing through text messages (SMS)',
        'A secure messaging app'
      ],
      correctIndex: 2
    },
    {
      question: 'Why do scammers create a sense of urgency?',
      options: [
        'To help you',
        'To make you act quickly without thinking',
        'To improve security',
        'To save time'
      ],
      correctIndex: 1
    },
    {
      question: 'Which password habit is safest?',
      options: [
        'Using the same password everywhere',
        'Sharing passwords with friends',
        'Writing your password in an email',
        'Using strong, different passwords for each account'
      ],
      correctIndex: 3
    },
    {
      question: 'Someone calls claiming to be from your bank and asks for your PIN to \u201Cverify your account.\u201D What is the safest response?',
      options: [
        'Give the PIN if they sound professional',
        'Hang up and call your bank using the official number on their website',
        'Provide partial information',
        'Ignore and continue the call'
      ],
      correctIndex: 1
    },
    {
      question: 'You receive a text message: \u201CYou won a prize! Click here to claim it.\u201D What should you do?',
      options: [
        'Click the link quickly',
        'Delete the message and do not click the link',
        'Reply asking for more details',
        'Share it with friends'
      ],
      correctIndex: 1
    },
    {
      question: 'Which action helps protect you from phishing damage?',
      options: [
        'Using the same password for all accounts',
        'Sharing passwords with coworkers',
        'Ignoring security warnings',
        'Enabling multi-factor authentication (MFA)'
      ],
      correctIndex: 3
    }
  ];

  var LETTERS = ['A', 'B', 'C', 'D'];
  var TOTAL = QUESTIONS.length;

  /* ------------------------------------------------
     State
     ------------------------------------------------ */
  var currentIndex = 0;
  var score = 0;
  var answered = false;
  var selectedIndex = -1;

  /* ------------------------------------------------
     DOM References
     ------------------------------------------------ */
  var progressEl = document.getElementById('quiz-progress');
  var questionText = document.getElementById('quiz-question-text');
  var optionsContainer = document.getElementById('quiz-options');
  var submitBtn = document.getElementById('quiz-submit-btn');
  var feedbackEl = document.getElementById('quiz-feedback');
  var feedbackText = document.getElementById('quiz-feedback-text');
  var nextBtn = document.getElementById('quiz-next-btn');
  var scoreEl = document.getElementById('quiz-score');
  var quizArea = document.getElementById('quiz-area');
  var resultsSection = document.getElementById('quiz-results');
  var resultsCard = document.getElementById('quiz-results-card');
  var resultsScore = document.getElementById('quiz-results-score');
  var resultsPercentage = document.getElementById('quiz-results-percentage');
  var resultsMessage = document.getElementById('quiz-results-message');
  var restartBtn = document.getElementById('quiz-restart-btn');
  var confettiCanvas = document.getElementById('confetti-canvas');

  /* ------------------------------------------------
     Render a Question
     ------------------------------------------------ */
  function renderQuestion() {
    var q = QUESTIONS[currentIndex];
    answered = false;
    selectedIndex = -1;

    progressEl.textContent = 'Question ' + (currentIndex + 1) + ' of ' + TOTAL;
    questionText.textContent = q.question;

    optionsContainer.innerHTML = '';
    q.options.forEach(function (opt, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.innerHTML =
        '<span class="option-letter">' + LETTERS[i] + '</span>' +
        '<span class="option-text">' + escapeHtml(opt) + '</span>';
      btn.addEventListener('click', function () { selectOption(i); });
      optionsContainer.appendChild(btn);
    });

    submitBtn.disabled = true;
    submitBtn.hidden = false;
    feedbackEl.hidden = true;
    feedbackEl.className = '';
    scoreEl.textContent = 'Score: ' + score + ' / ' + (currentIndex);
  }

  /* ------------------------------------------------
     Select an Option
     ------------------------------------------------ */
  function selectOption(index) {
    if (answered) return;
    selectedIndex = index;

    var buttons = optionsContainer.querySelectorAll('.quiz-option');
    buttons.forEach(function (btn, i) {
      btn.classList.toggle('selected', i === index);
      btn.setAttribute('aria-checked', i === index ? 'true' : 'false');
    });

    submitBtn.disabled = false;
  }

  /* ------------------------------------------------
     Submit Answer
     ------------------------------------------------ */
  function submitAnswer() {
    if (answered || selectedIndex < 0) return;
    answered = true;

    var q = QUESTIONS[currentIndex];
    var buttons = optionsContainer.querySelectorAll('.quiz-option');
    var isCorrect = selectedIndex === q.correctIndex;

    buttons.forEach(function (btn, i) {
      btn.disabled = true;
      if (i === q.correctIndex) btn.classList.add('correct');
      if (i === selectedIndex && !isCorrect) btn.classList.add('incorrect');
    });

    if (isCorrect) {
      score++;
      feedbackText.textContent = 'Correct! Well done.';
      feedbackEl.className = 'feedback-correct';
    } else {
      feedbackText.textContent =
        'Incorrect. The correct answer is ' +
        LETTERS[q.correctIndex] + ': ' + q.options[q.correctIndex] + '.';
      feedbackEl.className = 'feedback-incorrect';
    }

    submitBtn.hidden = true;
    feedbackEl.hidden = false;

    if (currentIndex === TOTAL - 1) {
      nextBtn.textContent = 'See Results';
    } else {
      nextBtn.textContent = 'Next Question';
    }

    scoreEl.textContent = 'Score: ' + score + ' / ' + (currentIndex + 1);
  }

  /* ------------------------------------------------
     Next Question / Show Results
     ------------------------------------------------ */
  function goNext() {
    if (currentIndex < TOTAL - 1) {
      currentIndex++;
      renderQuestion();
    } else {
      showResults();
    }
  }

  /* ------------------------------------------------
     Show Results
     ------------------------------------------------ */
  function showResults() {
    quizArea.hidden = true;
    resultsSection.hidden = false;

    var pct = Math.round((score / TOTAL) * 100);
    resultsScore.textContent = score + ' / ' + TOTAL;
    resultsPercentage.textContent = pct + '%';

    resultsCard.className = '';

    if (score === TOTAL) {
      resultsCard.classList.add('tier-perfect');
      resultsMessage.textContent =
        'Perfect score! You have an outstanding understanding of phishing and social engineering. Keep up the excellent work!';
      launchConfetti();
    } else if (score >= 11) {
      resultsCard.classList.add('tier-excellent');
      resultsMessage.textContent =
        'Excellent! You have a strong understanding of phishing threats. Stay vigilant and keep learning.';
    } else if (score >= 6) {
      resultsCard.classList.add('tier-pass');
      resultsMessage.textContent =
        'Good effort! You passed, but there is room to improve. Review the topics you missed and try again.';
    } else {
      resultsCard.classList.add('tier-fail');
      resultsMessage.textContent =
        'You need more practice spotting phishing attempts. Review our resources and retake the quiz to improve your skills.';
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------
     Restart Quiz
     ------------------------------------------------ */
  function restartQuiz() {
    currentIndex = 0;
    score = 0;
    answered = false;
    selectedIndex = -1;

    resultsSection.hidden = true;
    quizArea.hidden = false;
    renderQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------
     Confetti Animation (14/14 only)
     ------------------------------------------------ */
  function launchConfetti() {
    var ctx = confettiCanvas.getContext('2d');
    var W = window.innerWidth;
    var H = window.innerHeight;
    confettiCanvas.width = W;
    confettiCanvas.height = H;

    var PARTICLE_COUNT = 120;
    var COLORS = [
      '#217EAA', '#0BA484', '#F5D65C',
      '#DC3545', '#1A6589', '#E6F2F8',
      '#FF6B6B', '#48DBFB', '#FF9FF3'
    ];

    var particles = [];
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H * -1,
        w: Math.random() * 8 + 4,
        h: Math.random() * 6 + 3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 3,
        vy: Math.random() * 3 + 2,
        opacity: 1
      });
    }

    var startTime = Date.now();
    var DURATION = 5000;

    function frame() {
      var elapsed = Date.now() - startTime;
      ctx.clearRect(0, 0, W, H);

      if (elapsed > DURATION) {
        ctx.clearRect(0, 0, W, H);
        return;
      }

      var fadeStart = DURATION * 0.7;
      var globalAlpha = elapsed > fadeStart
        ? 1 - (elapsed - fadeStart) / (DURATION - fadeStart)
        : 1;

      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.rotation += p.rotationSpeed;

        ctx.save();
        ctx.globalAlpha = globalAlpha * p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------
     Utilities
     ------------------------------------------------ */
  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  /* ------------------------------------------------
     Welcome Popup
     ------------------------------------------------ */
  var WELCOME_COMPONENT_PATH = 'components/quiz-welcome-popup.html';

  function showWelcomePopup() {
    var container = document.getElementById('quiz-welcome-container');
    if (!container) { startQuiz(); return; }

    fetch(WELCOME_COMPONENT_PATH)
      .then(function (res) {
        if (!res.ok) throw new Error('Failed to load welcome popup');
        return res.text();
      })
      .then(function (html) {
        container.innerHTML = html;

        var overlay = document.getElementById('quiz-welcome-overlay');
        var startBtn = document.getElementById('quiz-welcome-start-btn');
        if (!overlay || !startBtn) { startQuiz(); return; }

        startBtn.addEventListener('click', function () {
          overlay.setAttribute('hidden', '');
          startQuiz();
        });
      })
      .catch(function () { startQuiz(); });
  }

  function startQuiz() {
    renderQuestion();
  }

  /* ------------------------------------------------
     Event Listeners
     ------------------------------------------------ */
  submitBtn.addEventListener('click', submitAnswer);
  nextBtn.addEventListener('click', goNext);
  restartBtn.addEventListener('click', restartQuiz);

  /* ------------------------------------------------
     Initialise
     ------------------------------------------------ */
  function init() {
    showWelcomePopup();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
