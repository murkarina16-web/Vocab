// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: sf:wand.and.stars;
const fm = FileManager.local();
const path = fm.joinPath(fm.documentsDirectory(), "ChineseVocabulary.json");

const initial = [
  ["强调", "qiáng diào", "Подчёркивать, акцентировать", "老师反复强调发音的重要性。"],
  ["吐字", "tǔ zì", "Артикулировать, произносить слова", "唱歌时要注意吐字。"],
  ["吐字清楚", "tǔ zì qīng chu", "Чётко произносить слова", "她说话时吐字很清楚。"],
  ["集中", "jí zhōng", "Сосредоточивать, концентрировать", "我很难集中注意力。"],
  ["接近", "jiē jìn", "Приближаться, быть близким", "他的发音很接近母语者的发音。"]
];

let db = fm.fileExists(path)
  ? JSON.parse(fm.readString(path))
  : {words: initial, order: [], pos: 0, slot: -1};

function save() {
  fm.writeString(path, JSON.stringify(db));
}

function shuffle() {
  const a = db.words.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function current() {
  const slot = Math.floor(Date.now() / 180000);
  if (!db.order.length || db.order.length !== db.words.length) {
    db.order = shuffle();
    db.pos = 0;
    db.slot = slot;
  } else if (slot !== db.slot) {
    const previous = db.order[db.pos];
    db.pos++;
    if (db.pos >= db.order.length) {
      db.order = shuffle();
      if (db.order.length > 1 && db.order[0] === previous) {
        [db.order[0], db.order[1]] = [db.order[1], db.order[0]];
      }
      db.pos = 0;
    }
    db.slot = slot;
  }
  save();
  return db.words[db.order[db.pos]];
}

async function edit(index) {
  const old = index < 0 ? ["", "", "", ""] : db.words[index];
  const a = new Alert();
  a.title = index < 0 ? "Добавить слово" : "Редактировать слово";
  ["Иероглифы", "Пиньинь", "Перевод", "Пример"].forEach(
    (v, i) => a.addTextField(v, old[i])
  );
  a.addAction("Сохранить");
  a.addCancelAction("Отмена");
  if (await a.presentAlert() === -1) return;
  const word = [0, 1, 2, 3].map(i => a.textFieldValue(i).trim());
  if (!word[0]) return;
  if (index < 0) db.words.push(word);
  else db.words[index] = word;
  db.order = [];
  save();
}

function makeWidget() {
  const w = new ListWidget();
  w.backgroundColor = new Color("#F1EDE5");
  w.setPadding(12, 16, 12, 16);
  w.url = URLScheme.forRunningScript();
  const word = current();

  function line(s, n, c, bold = false) {
    const t = w.addText(s);
    t.font = bold ? Font.boldSystemFont(n) : Font.systemFont(n);
    t.textColor = new Color(c);
    t.minimumScaleFactor = 0.55;
    t.lineLimit = 1;
    return t;
  }

  line("每日积累  ·  中文", 11, "#78846E");
  w.addSpacer(4);

  if (word) {
    line(word[0], 32, "#414C3C", true);
    line(word[1], 13, "#78846E");
    w.addSpacer(3);
    line(word[2], 13, "#414C3C");
    w.addSpacer(5);
    line(word[3], 13, "#414C3C");
  } else {
    line("Добавьте слово", 18, "#414C3C");
  }

  w.addSpacer();
  w.refreshAfterDate = new Date(Date.now() + 180000);
  return w;
}

async function menu() {
  while (true) {
    const a = new Alert();
    a.title = "Мой китайский словарь";
    a.message = db.words.length + " слов";
    a.addAction("Добавить слово");
    a.addAction("Редактировать / удалить");
    a.addAction("Посмотреть виджет");
    a.addAction("Следующее слово");
    a.addCancelAction("Закрыть");

    const k = await a.presentSheet();
    if (k < 0) return;
    if (k === 0) await edit(-1);

    if (k === 1 && db.words.length) {
      const b = new Alert();
      b.title = "Выберите слово";
      db.words.forEach(w => b.addAction(w[0]));
      b.addCancelAction("Назад");
      const i = await b.presentSheet();

      if (i >= 0) {
        const c = new Alert();
        c.title = db.words[i][0];
        c.addAction("Редактировать");
        c.addDestructiveAction("Удалить");
        c.addCancelAction("Назад");
        const j = await c.presentSheet();
        if (j === 0) await edit(i);
        if (j === 1) {
          db.words.splice(i, 1);
          db.order = [];
          save();
        }
      }
    }

    if (k === 2) await makeWidget().presentMedium();

    if (k === 3) {
      db.slot = -1;
      save();
      await makeWidget().presentMedium();
    }
  }
}

if (config.runsInWidget) {
  Script.setWidget(makeWidget());
} else {
  await menu();
}

Script.complete();
